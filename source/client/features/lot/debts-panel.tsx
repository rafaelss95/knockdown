import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import type { TextColor } from '#source/client/design-system/tone';
import type { DebtRequest, LotPageView } from '#source/contract/api';
import type { DebtView } from '#source/contract/shared';
import { recordDebt, removeDebt } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { DateField } from '#source/client/design-system/date-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PlusIcon } from '#source/client/design-system/icon';
import { Space } from '#source/client/design-system/layout';
import { LinkField } from '#source/client/design-system/link-field';
import { List } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import {
  Paragraph,
  Subheading,
  Text,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatCalendarDate, formatMoney, parseWholeNumber } from '#source/client/format';
import { centsOrZero, FormError, formText, optionalCents } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import {
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtPaymentStatusLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { likelihoodReasonText } from '#source/client/texts/sentences';
import { WindowName } from '#source/contract/app-addresses';
import {
  DebtKind,
  DebtLikelihood,
  DebtPayer,
  DebtProblem,
  DebtPaymentStatus,
} from '#source/domain/debt';
import { textLimits, TextKind } from '#source/domain/field-limits';

const debtKindOptions = optionsOf(Object.values(DebtKind), debtKindLabel);
const debtPaymentStatusOptions = optionsOf(
  Object.values(DebtPaymentStatus),
  debtPaymentStatusLabel,
);
const debtPayerOptions = optionsOf(Object.values(DebtPayer), debtPayerLabel);

export function DebtsPanel(props: DebtsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const [kind, setKind] = useState<DebtKind | null>(DebtKind.MUNICIPAL_PROPERTY_TAX);
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.debt.title}>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.debt.propertyTaxSteps}
      </Paragraph>
      <DebtsSummary
        onRemove={(debtId) => action.run(() => removeDebt(props.view.opportunity.id, debtId))}
        view={props.view}
      />
      <FormDialog
        doneText={screenCopy.debt.added}
        isSaving={action.isSaving()}
        onSubmit={(form) => action.run(() => recordDebt(props.view.opportunity.id, debtFrom(form)))}
        problems={action.problems()}
        route={WindowName.NEW_DEBT}
        title={screenCopy.debt.add}
        triggerIcon={PlusIcon}
        triggerLabel={screenCopy.debt.add}
      >
        <DebtFields kind={kind} onKindChange={setKind} />
      </FormDialog>
    </Panel>
  );
}

export function DebtsSummary(props: DebtsSummaryProps): ReactNode {
  return props.view.analysis.debts.length > 0 ? (
    <>
      {props.view.debtGroups.map((group) => (
        <Fragment key={contentKey(group)}>
          {group.period == null ? null : <Subheading>{debtPeriodLabel(group.period)}</Subheading>}
          <List.Root gap={Space.LARGE}>
            {group.debts.map((entry) => (
              <DebtItem entry={entry} key={contentKey(entry)} onRemove={props.onRemove} />
            ))}
          </List.Root>
        </Fragment>
      ))}
      <Paragraph size={TextSize.BODY}>
        {screenCopy.debt.buyerTitle}:{' '}
        {formatMoney(props.view.analysis.debtLine?.amountInCents ?? 0)}
      </Paragraph>
    </>
  ) : (
    <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
      {screenCopy.debt.empty}
    </Paragraph>
  );
}

function DebtItem(props: DebtItemProps): ReactNode {
  const { onRemove } = props;
  const { likelihood } = props.entry;
  return (
    <List.Item>
      <Paragraph size={TextSize.BODY}>
        <Text weight={TextWeight.SEMIBOLD}>
          {debtKindLabel(props.entry.debt.kind)}{' '}
          {props.entry.debt.year == null ? '' : String(props.entry.debt.year)}
        </Text>{' '}
        {props.entry.debt.description}{' '}
        <Text isNumeric>{formatMoney(props.entry.totalInCents)}</Text>
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.debt.principal} {formatMoney(props.entry.debt.principalInCents)} ·{' '}
        {screenCopy.debt.fine} {formatMoney(props.entry.debt.fineInCents)} ·{' '}
        {screenCopy.debt.interest} {formatMoney(props.entry.debt.interestInCents)} ·{' '}
        {debtPaymentStatusLabel(props.entry.debt.paymentStatus)} · {screenCopy.debt.payer}:{' '}
        {debtPayerLabel(props.entry.debt.payer)} · {copy.common.referenceDate}{' '}
        {formatCalendarDate(props.entry.debt.referenceDate)} · {copy.lot.source}:{' '}
        {props.entry.debt.source}
      </Paragraph>
      <Paragraph size={TextSize.BODY} tone={likelihoodTone(likelihood.likelihood)}>
        {screenCopy.debt.likelihood}:{' '}
        <Text weight={TextWeight.SEMIBOLD}>{debtLikelihoodLabel(likelihood.likelihood)}</Text>,{' '}
        {likelihoodReasonText(likelihood.reason)}.
      </Paragraph>
      {onRemove ? (
        <Button look={ButtonLook.SECONDARY} onClick={() => onRemove(props.entry.id)}>
          {copy.action.remove}
        </Button>
      ) : null}
    </List.Item>
  );
}

function likelihoodTone(likelihood: DebtLikelihood): TextColor {
  switch (likelihood) {
    case DebtLikelihood.HIGH:
      return Tone.DANGER;
    case DebtLikelihood.LOW:
      return Emphasis.SOFT;
    case DebtLikelihood.MEDIUM:
      return Tone.ACCENT;
  }
}

function debtFrom(form: FormData): DebtRequest {
  const kind = enumValue(Object.values(DebtKind), formText(form, 'kind'));
  const paymentStatus = enumValue(
    Object.values(DebtPaymentStatus),
    formText(form, 'paymentStatus'),
  );
  const payer = enumValue(Object.values(DebtPayer), formText(form, 'payer'));
  if (kind == null || paymentStatus == null || payer == null) {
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
    paymentStatus,
    principalInCents,
    referenceDate: formText(form, 'referenceDate'),
    source: formText(form, 'source'),
    year,
  };
}

function OtherDebtField(props: OtherDebtFieldProps): ReactNode {
  switch (props.kind) {
    case DebtKind.CONDOMINIUM:
    case DebtKind.CONSTRUCTION_SOCIAL_SECURITY:
    case DebtKind.FIRE_SAFETY_FEE:
    case DebtKind.LAUDEMIUM:
    case DebtKind.MUNICIPAL_PROPERTY_TAX:
      return null;
    case DebtKind.OTHER:
      return (
        <TextField
          isRequired
          label={screenCopy.debt.otherWhat}
          maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
          name="description"
        />
      );
    case null:
      return null;
  }
}

function DebtFields({ kind, onKindChange }: DebtFieldsProps): ReactNode {
  return (
    <>
      <LinkField
        hint={screenCopy.debt.linkHint}
        isRequired
        label={screenCopy.debt.link}
        maximumLength={textLimits[TextKind.LINK].maximumLength}
        name="source"
      />
      <SelectField
        label={screenCopy.debt.kind}
        name="kind"
        onChange={(value) => {
          onKindChange(enumValue(Object.values(DebtKind), value));
        }}
        options={debtKindOptions}
        value={kind ?? ''}
      />
      <OtherDebtField kind={kind} />
      <FieldRow>
        <NumberField hint={screenCopy.debt.yearHint} label={screenCopy.debt.year} name="year" />
        <DateField
          hint={copy.common.referenceDateHint}
          isRequired
          label={copy.common.referenceDate}
          name="referenceDate"
        />
      </FieldRow>
      <DebtAmountFields />
    </>
  );
}

function DebtAmountFields(): ReactNode {
  return (
    <>
      <FieldRow>
        <MoneyField
          hint={screenCopy.debt.principalHint}
          isRequired
          label={screenCopy.debt.principal}
          name="principal"
        />
        <MoneyField label={screenCopy.debt.fine} name="fine" />
        <MoneyField label={screenCopy.debt.interest} name="interest" />
      </FieldRow>
      <FieldRow>
        <SelectField
          defaultValue={DebtPaymentStatus.OPEN}
          label={screenCopy.debt.paymentStatus}
          name="paymentStatus"
          options={debtPaymentStatusOptions}
        />
        <SelectField
          defaultValue={DebtPayer.BUYER}
          hint={screenCopy.debt.payerHint}
          label={screenCopy.debt.payer}
          name="payer"
          options={debtPayerOptions}
        />
      </FieldRow>
    </>
  );
}

type DebtFieldsProps = { kind: DebtKind | null; onKindChange: (kind: DebtKind | null) => void };

type DebtItemProps = { entry: DebtView; onRemove: ((debtId: string) => Promise<boolean>) | null };

type DebtsPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type DebtsSummaryProps = {
  onRemove: ((debtId: string) => Promise<boolean>) | null;
  view: LotPageView;
};

type OtherDebtFieldProps = { kind: DebtKind | null };
