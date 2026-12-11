import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import type { DebtRequest, LotPageView } from '#source/contract/api.ts';
import type { StoredDebt } from '#source/contract/shared.ts';
import type { LikelihoodEntry } from '#source/domain/debt.ts';
import type { SaleType } from '#source/domain/diligence.ts';
import { recordDebt, removeDebt } from '#source/client/api/lots.ts';
import {
  copy,
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtStatusLabel,
  likelihoodReasonText,
} from '#source/client/copy.ts';
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { LinkField } from '#source/client/design-system/fields/link-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Space } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import {
  Paragraph,
  Subheading,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatCalendarDate, formatMoney, parseWholeNumber } from '#source/client/format.ts';
import { centsOrZero, FormError, formText, optionalCents } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import {
  DebtKind,
  DebtLikelihood,
  debtLikelihood,
  DebtPayer,
  DebtPeriod,
  debtPeriod,
  DebtProblem,
  DebtStatus,
  debtTotalInCents,
} from '#source/domain/debt.ts';

const debtKindOptions = Object.values(DebtKind).map((kind) => ({
  label: debtKindLabel(kind),
  value: kind,
}));
const debtStatusOptions = Object.values(DebtStatus).map((status) => ({
  label: debtStatusLabel(status),
  value: status,
}));
const debtPayerOptions = Object.values(DebtPayer).map((payer) => ({
  label: debtPayerLabel(payer),
  value: payer,
}));
const periodOrder = [
  DebtPeriod.BEFORE_ACQUISITION,
  DebtPeriod.ACQUISITION_YEAR,
  DebtPeriod.AFTER_ACQUISITION,
  DebtPeriod.WITHOUT_YEAR,
] as const;

export function DebtsPanel(props: DebtsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const [kind, setKind] = useState<string>(DebtKind.MUNICIPAL_PROPERTY_TAX);
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.debtList}>
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {copy.propertyTaxSteps}
      </Paragraph>
      <DebtsSummary
        onRemove={async (debtId) =>
          action.run(async () => removeDebt(props.view.opportunity.id, debtId))
        }
        view={props.view}
      />
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => recordDebt(props.view.opportunity.id, debtFrom(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.addDebt}
        triggerIcon={IconKind.PLUS}
        triggerLabel={copy.addDebt}
      >
        <LinkField hint={copy.debtLinkHint} isRequired label={copy.debtLink} name="source" />
        <SelectField
          label={copy.debtKind}
          name="kind"
          onChange={setKind}
          options={debtKindOptions}
          value={kind}
        />
        {kind === DebtKind.OTHER ? (
          <TextField isRequired label={copy.otherDebtWhat} name="description" />
        ) : null}
        <FieldRow>
          <NumberField hint={copy.debtYearHint} label={copy.debtYear} name="year" />
          <DateField
            hint={copy.referenceDateHint}
            isRequired
            label={copy.referenceDate}
            name="referenceDate"
          />
        </FieldRow>
        <FieldRow>
          <MoneyField
            hint={copy.principalHint}
            isRequired
            label={copy.principal}
            name="principal"
          />
          <MoneyField label={copy.fine} name="fine" />
          <MoneyField label={copy.interest} name="interest" />
        </FieldRow>
        <FieldRow>
          <SelectField
            defaultValue={DebtStatus.OPEN}
            label={copy.debtStatus}
            name="status"
            options={debtStatusOptions}
          />
          <SelectField
            defaultValue={DebtPayer.BUYER}
            hint={copy.debtPayerHint}
            label={copy.debtPayer}
            name="payer"
            options={debtPayerOptions}
          />
        </FieldRow>
      </FormDialog>
    </Panel>
  );
}

export function DebtsSummary(props: DebtsSummaryProps): ReactNode {
  return props.view.analysis.debts.length > 0 ? (
    <>
      {debtGroups(props.view.analysis.debts, props.view.acquisitionYear).map((group) => (
        <Fragment key={contentKey(group)}>
          {group.period ? <Subheading>{debtPeriodLabel(group.period)}</Subheading> : null}
          <List gap={Space.LARGE}>
            {group.debts.map((entry) => (
              <DebtItem
                key={contentKey(entry)}
                entry={entry}
                onRemove={props.onRemove}
                saleType={props.view.opportunity.lot.saleType}
              />
            ))}
          </List>
        </Fragment>
      ))}
      <Paragraph size={TextSize.BODY}>
        {copy.buyerDebts}: {formatMoney(props.view.analysis.debtLine?.amountInCents ?? 0)}
      </Paragraph>
    </>
  ) : (
    <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
      {copy.emptyDebts}
    </Paragraph>
  );
}

function DebtItem(props: DebtItemProps): ReactNode {
  const { onRemove } = props;
  const likelihood = (): LikelihoodEntry => debtLikelihood(props.entry.debt, props.saleType);
  return (
    <ListItem>
      <Paragraph size={TextSize.BODY}>
        <Text weight={TextWeight.SEMIBOLD}>
          {debtKindLabel(props.entry.debt.kind)}{' '}
          {props.entry.debt.year == null ? '' : String(props.entry.debt.year)}
        </Text>{' '}
        {props.entry.debt.description}{' '}
        <Text isNumeric>{formatMoney(debtTotalInCents(props.entry.debt))}</Text>
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {copy.principal} {formatMoney(props.entry.debt.principalInCents)} · {copy.fine}{' '}
        {formatMoney(props.entry.debt.fineInCents)} · {copy.interest}{' '}
        {formatMoney(props.entry.debt.interestInCents)} · {debtStatusLabel(props.entry.debt.status)}{' '}
        · {copy.debtPayer}: {debtPayerLabel(props.entry.debt.payer)} · {copy.referenceDate}{' '}
        {formatCalendarDate(props.entry.debt.referenceDate)} · {copy.source}:{' '}
        {props.entry.debt.source}
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={likelihoodTone(likelihood().likelihood)}>
        {copy.debtLikelihood}:{' '}
        <Text weight={TextWeight.SEMIBOLD}>{debtLikelihoodLabel(likelihood().likelihood)}</Text>,{' '}
        {likelihoodReasonText(likelihood().reason)}.
      </Paragraph>
      {onRemove ? (
        <Button onClick={() => onRemove(props.entry.id)} tone={ButtonTone.SECONDARY}>
          {copy.remove}
        </Button>
      ) : null}
    </ListItem>
  );
}

function likelihoodTone(likelihood: DebtLikelihood): TextTone {
  switch (likelihood) {
    case DebtLikelihood.HIGH:
      return TextTone.DANGER;
    case DebtLikelihood.LOW:
      return TextTone.SOFT;
    case DebtLikelihood.MEDIUM:
      return TextTone.EMPHASIS;
  }
}

function debtGroups(debts: readonly StoredDebt[], acquisitionYear: number | null): DebtGroup[] {
  if (acquisitionYear == null) {
    return [{ debts, period: null }];
  }
  const groups: DebtGroup[] = [];
  for (const period of periodOrder) {
    const members = debts.filter((entry) => debtPeriod(entry.debt, acquisitionYear) === period);
    if (members.length === 0) {
      continue;
    }
    groups.push({ debts: members, period });
  }
  return groups;
}

function debtFrom(form: FormData): DebtRequest {
  const kind = enumValue(Object.values(DebtKind), formText(form, 'kind'));
  const status = enumValue(Object.values(DebtStatus), formText(form, 'status'));
  const payer = enumValue(Object.values(DebtPayer), formText(form, 'payer'));
  if (kind == null || status == null || payer == null) {
    throw new FormError(['debt']);
  }
  const principalInCents = optionalCents(form, 'principal');
  const fineInCents = centsOrZero(form, 'fine');
  const interestInCents = centsOrZero(form, 'interest');
  if (principalInCents == null || fineInCents == null || interestInCents == null) {
    throw new FormError([DebtProblem.AMOUNTS]);
  }
  const yearText = formText(form, 'year');
  const year = yearText.length === 0 ? null : parseWholeNumber(yearText);
  if (yearText.length > 0 && year == null) {
    throw new FormError([DebtProblem.YEAR]);
  }
  return {
    description: formText(form, 'description'),
    fineInCents,
    interestInCents,
    kind,
    payer,
    principalInCents,
    referenceDate: formText(form, 'referenceDate'),
    source: formText(form, 'source'),
    status,
    year,
  };
}

type DebtGroup = {
  debts: readonly StoredDebt[];
  period: DebtPeriod | null;
};

type DebtItemProps = {
  entry: StoredDebt;
  onRemove: ((debtId: string) => Promise<boolean>) | null;
  saleType: SaleType | null;
};

type DebtsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type DebtsSummaryProps = {
  onRemove: ((debtId: string) => Promise<boolean>) | null;
  view: LotPageView;
};
