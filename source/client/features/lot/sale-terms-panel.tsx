import type { ReactNode } from 'react';
import type { LotPageView, SaleTermsRequest } from '#source/contract/api.ts';
import type { SaleTermsVersion } from '#source/contract/shared.ts';
import type { AuctionStage, SaleTerms, SaleTermsPart } from '#source/domain/sale-terms.ts';
import { saveSaleTerms } from '#source/client/api/lots.ts';
import {
  acceptanceLabel,
  copy,
  momentText,
  occupancyLabel,
  saleTermsPartLabel,
  stageLabel,
} from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { Collapsible } from '#source/client/design-system/collapsible.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { TimeField } from '#source/client/design-system/fields/time-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Space } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import {
  centsToField,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  parseCents,
} from '#source/client/format.ts';
import { FormError, formText, formTexts } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import {
  Acceptance,
  emptySaleTerms,
  Occupancy,
  SaleTermsProblem,
  saleTermsChanges,
} from '#source/domain/sale-terms.ts';

const stageNames = ['first', 'second', 'third'] as const;
const acceptanceOptions = Object.values(Acceptance).map((acceptance) => ({
  label: acceptanceLabel(acceptance),
  value: acceptance,
}));
const occupancyOptions = Object.values(Occupancy).map((occupancy) => ({
  label: occupancyLabel(occupancy),
  value: occupancy,
}));

export function SaleTermsPanel(props: SaleTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const terms = props.view.saleTerms;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.saleTerms}>
      {props.view.saleTermsHistory.length > 0 ? <SaleTermsFigures terms={terms} /> : null}
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => saveSaleTerms(props.view.opportunity.id, saleTermsFrom(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.changeSaleTerms}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.changeSaleTerms}
        triggerSize={ButtonSize.SMALL}
      >
        <TextField defaultValue={terms.auctioneer} label={copy.auctioneer} name="auctioneer" />
        {stageNames.map((stageName, index) => (
          <StageFields key={stageName} number={index + 1} stage={terms.stages[index] ?? null} />
        ))}
        <TextField
          defaultValue={terms.commissionRule}
          label={copy.commissionRule}
          name="commissionRule"
        />
        <TextAreaField
          defaultValue={terms.paymentRules}
          label={copy.paymentRules}
          name="paymentRules"
        />
        <FieldRow>
          <SelectField
            defaultValue={terms.financingAcceptance}
            label={copy.financingAcceptance}
            name="financing"
            options={acceptanceOptions}
          />
          <SelectField
            defaultValue={terms.fgtsAcceptance}
            label={copy.fgtsAcceptance}
            name="fgts"
            options={acceptanceOptions}
          />
        </FieldRow>
        <SelectField
          defaultValue={terms.occupancy}
          label={copy.occupancy}
          name="occupancy"
          options={occupancyOptions}
        />
        <TextAreaField
          defaultValue={terms.declaredDebts}
          label={copy.declaredDebts}
          name="declaredDebts"
        />
        <TextField defaultValue={terms.source} label={copy.source} name="source" />
      </FormDialog>
      {props.view.saleTermsHistory.length > 0 ? (
        <SaleTermsHistory history={props.view.saleTermsHistory} />
      ) : null}
    </Panel>
  );
}

function StageFields(props: StageFieldsProps): ReactNode {
  return (
    <FieldRow>
      <DateField
        defaultValue={props.stage?.startsOn ?? ''}
        label={`${copy.stageDate} ${String(props.number)}`}
        name="stageDate"
      />
      <TimeField
        defaultValue={props.stage?.startsAt ?? ''}
        label={copy.stageTime}
        name="stageTime"
      />
      <MoneyField
        defaultValue={centsToField(props.stage?.minimumPriceInCents ?? null)}
        label={copy.stagePrice}
        name="stagePrice"
      />
    </FieldRow>
  );
}

export function SaleTermsFigures(props: SaleTermsFiguresProps): ReactNode {
  return (
    <FigureList
      figures={[
        { label: copy.auctioneer, value: filledText(props.terms.auctioneer) },
        ...props.terms.stages.map((stage, index) => ({
          label: `${copy.stageDate} ${String(index + 1)}`,
          value: `${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)} · ${formatMoney(stage.minimumPriceInCents)}`,
        })),
        { label: copy.commissionRule, value: filledText(props.terms.commissionRule) },
        { label: copy.paymentRules, value: filledText(props.terms.paymentRules) },
        {
          label: copy.financingAcceptance,
          value: acceptanceLabel(props.terms.financingAcceptance),
        },
        { label: copy.fgtsAcceptance, value: acceptanceLabel(props.terms.fgtsAcceptance) },
        { label: copy.occupancy, value: occupancyLabel(props.terms.occupancy) },
        { label: copy.declaredDebts, value: filledText(props.terms.declaredDebts) },
        { label: copy.source, value: filledText(props.terms.source) },
      ]}
    />
  );
}

function historyEntries(history: SaleTermsHistoryProps['history']): readonly HistoryEntry[] {
  const found: HistoryEntry[] = [];
  let previous = emptySaleTerms();
  for (const version of history) {
    found.push({ parts: saleTermsChanges(previous, version.terms), version });
    previous = version.terms;
  }
  return found.toReversed();
}

function SaleTermsHistory(props: SaleTermsHistoryProps): ReactNode {
  const entries = historyEntries(props.history);
  return (
    <Collapsible label={copy.saleTermsHistory}>
      <List gap={Space.LARGE}>
        {entries.map((entry) => (
          <ListItem key={contentKey(entry)}>
            <Paragraph size={TextSize.BODY}>
              {formatDateTime(entry.version.createdAt)} · {entry.version.authorName} ·{' '}
              {entry.version.terms.source.length === 0
                ? copy.sourcePending
                : entry.version.terms.source}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
              {stagesText(entry.version.terms)}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
              {entry.parts.length === 0
                ? copy.checkedAgain
                : `${copy.changedParts}: ${entry.parts.map((part) => saleTermsPartLabel(part)).join(', ')}`}
            </Paragraph>
          </ListItem>
        ))}
      </List>
    </Collapsible>
  );
}

function stagesText(terms: SaleTerms): string {
  if (terms.stages.length === 0) {
    return copy.stagesPending;
  }
  return terms.stages
    .map((stage, index) => {
      const price =
        stage.minimumPriceInCents == null
          ? copy.pricePending
          : formatMoney(stage.minimumPriceInCents);
      return `${stageLabel(index + 1)}: ${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)}, ${price}`;
    })
    .join(' · ');
}

function filledText(text: string): string {
  return text.trim().length === 0 ? copy.blankChoice : text;
}

function saleTermsFrom(form: FormData): SaleTermsRequest {
  const financingAcceptance = enumValue(Object.values(Acceptance), formText(form, 'financing'));
  const fgtsAcceptance = enumValue(Object.values(Acceptance), formText(form, 'fgts'));
  const occupancy = enumValue(Object.values(Occupancy), formText(form, 'occupancy'));
  if (financingAcceptance == null || fgtsAcceptance == null || occupancy == null) {
    throw new FormError(['sale-terms']);
  }
  return {
    auctioneer: formText(form, 'auctioneer'),
    commissionRule: formText(form, 'commissionRule'),
    declaredDebts: formText(form, 'declaredDebts'),
    fgtsAcceptance,
    financingAcceptance,
    occupancy,
    paymentRules: formText(form, 'paymentRules'),
    source: formText(form, 'source'),
    stages: stagesFrom(form),
  };
}

function stagesFrom(form: FormData): AuctionStage[] {
  const prices = formTexts(form, 'stagePrice');
  const times = formTexts(form, 'stageTime');
  const stages: AuctionStage[] = [];
  for (const [index, date] of formTexts(form, 'stageDate').entries()) {
    if (date.trim().length === 0) {
      continue;
    }
    const priceText = (prices[index] ?? '').trim();
    const minimumPriceInCents = priceText.length === 0 ? null : parseCents(priceText);
    if (priceText.length > 0 && minimumPriceInCents == null) {
      throw new FormError([SaleTermsProblem.STAGE_PRICE]);
    }
    const time = (times[index] ?? '').trim();
    stages.push({
      minimumPriceInCents,
      startsAt: time.length === 0 ? null : time,
      startsOn: date.trim(),
    });
  }
  return stages;
}

type HistoryEntry = {
  parts: readonly SaleTermsPart[];
  version: SaleTermsVersion;
};

type SaleTermsFiguresProps = {
  terms: SaleTerms;
};

type SaleTermsHistoryProps = {
  history: readonly SaleTermsVersion[];
};

type StageFieldsProps = {
  number: number;
  stage: AuctionStage | null;
};

type SaleTermsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
