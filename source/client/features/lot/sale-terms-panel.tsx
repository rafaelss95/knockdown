import type { ReactNode } from 'react';
import type { LotPageView, SaleTermsRequest } from '#source/contract/api';
import type { SaleTermsChange } from '#source/contract/shared';
import type { AuctionStage, SaleTerms } from '#source/domain/sale-terms';
import { saveSaleTerms } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { Collapsible } from '#source/client/design-system/collapsible';
import { DateField } from '#source/client/design-system/date-field';
import { FigureList } from '#source/client/design-system/figure-list';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PenIcon } from '#source/client/design-system/icon';
import { Space } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { TimeField } from '#source/client/design-system/time-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import {
  centsToField,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  parseCents,
} from '#source/client/format';
import { FormError, formText, formTexts } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { stageLabel } from '#source/client/texts/group-labels';
import {
  acceptanceLabel,
  occupancyLabel,
  saleTermsPartLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { momentText } from '#source/client/texts/sentences';
import { WindowName } from '#source/contract/app-addresses';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { Acceptance, Occupancy, SaleTermsProblem } from '#source/domain/sale-terms';

const stageNames = ['first', 'second', 'third'] as const;
const acceptanceOptions = optionsOf(Object.values(Acceptance), acceptanceLabel);
const occupancyOptions = optionsOf(Object.values(Occupancy), occupancyLabel);

export function SaleTermsPanel(props: SaleTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const terms = props.view.saleTerms;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.saleTerms.title}>
      {props.view.saleTermsHistory.length > 0 ? <SaleTermsFigures terms={terms} /> : null}
      <FormDialog
        doneText={screenCopy.saleTerms.saved}
        isSaving={action.isSaving()}
        onSubmit={(form) =>
          action.run(() => saveSaleTerms(props.view.opportunity.id, saleTermsFrom(form)))
        }
        problems={action.problems()}
        route={WindowName.SALE_TERMS}
        title={screenCopy.saleTerms.change}
        triggerIcon={PenIcon}
        triggerLabel={screenCopy.saleTerms.change}
        triggerSize={ButtonSize.SMALL}
      >
        <SaleTermsFields terms={terms} />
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
        label={`${screenCopy.auction.stageDate} ${String(props.number)}`}
        name="stageDate"
      />
      <TimeField
        defaultValue={props.stage?.startsAt ?? ''}
        label={screenCopy.auction.stageTime}
        name="stageTime"
      />
      <MoneyField
        defaultValue={centsToField(props.stage?.minimumPriceInCents ?? null)}
        label={screenCopy.auction.stagePrice}
        name="stagePrice"
      />
    </FieldRow>
  );
}

export function SaleTermsFigures(props: SaleTermsFiguresProps): ReactNode {
  return (
    <FigureList
      figures={[
        { label: screenCopy.auction.auctioneer, value: filledText(props.terms.auctioneer) },
        ...props.terms.stages.map((stage, index) => ({
          label: `${screenCopy.auction.stageDate} ${String(index + 1)}`,
          value: `${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)} · ${formatMoney(stage.minimumPriceInCents)}`,
        })),
        { label: screenCopy.deal.commissionRule, value: filledText(props.terms.commissionRule) },
        { label: screenCopy.saleTerms.paymentRules, value: filledText(props.terms.paymentRules) },
        {
          label: screenCopy.saleTerms.financingAcceptance,
          value: acceptanceLabel(props.terms.financingAcceptance),
        },
        {
          label: screenCopy.saleTerms.fgtsAcceptance,
          value: acceptanceLabel(props.terms.fgtsAcceptance),
        },
        { label: screenCopy.saleTerms.occupancy, value: occupancyLabel(props.terms.occupancy) },
        { label: screenCopy.debt.declaredTitle, value: filledText(props.terms.declaredDebts) },
        { label: copy.lot.source, value: filledText(props.terms.source) },
      ]}
    />
  );
}

function SaleTermsHistory(props: SaleTermsHistoryProps): ReactNode {
  const entries = props.history.toReversed();
  return (
    <Collapsible label={screenCopy.saleTerms.history}>
      <List.Root gap={Space.LARGE}>
        {entries.map((entry) => (
          <List.Item key={contentKey(entry)}>
            <Paragraph size={TextSize.BODY}>
              {formatDateTime(entry.createdAt)} · {entry.authorName} ·{' '}
              {entry.terms.source.length === 0 ? copy.lot.sourcePending : entry.terms.source}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
              {stagesText(entry.terms)}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
              {entry.changedParts.length === 0
                ? copy.common.checkedAgain
                : `${copy.common.changedParts}: ${entry.changedParts.map((part) => saleTermsPartLabel(part)).join(', ')}`}
            </Paragraph>
          </List.Item>
        ))}
      </List.Root>
    </Collapsible>
  );
}

function stagesText(terms: SaleTerms): string {
  if (terms.stages.length === 0) {
    return screenCopy.auction.stagesPending;
  }
  return terms.stages
    .map((stage, index) => {
      const price =
        stage.minimumPriceInCents == null
          ? copy.lot.pricePending
          : formatMoney(stage.minimumPriceInCents);
      return `${stageLabel(index + 1)}: ${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)}, ${price}`;
    })
    .join(' · ');
}

function filledText(text: string): string {
  return text.trim().length === 0 ? copy.common.blankChoice : text;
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

function stagesFrom(form: FormData): ReadonlyArray<AuctionStage> {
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

function SaleTermsFields({ terms }: SaleTermsFieldsProps): ReactNode {
  return (
    <>
      <TextField
        defaultValue={terms.auctioneer}
        label={screenCopy.auction.auctioneer}
        maximumLength={textLimits[TextKind.NAME].maximumLength}
        name="auctioneer"
      />
      {stageNames.map((stageName, index) => (
        <StageFields key={stageName} number={index + 1} stage={terms.stages[index] ?? null} />
      ))}
      <TextField
        defaultValue={terms.commissionRule}
        label={screenCopy.deal.commissionRule}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="commissionRule"
      />
      <TextAreaField
        defaultValue={terms.paymentRules}
        label={screenCopy.saleTerms.paymentRules}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="paymentRules"
      />
      <AcceptanceFields terms={terms} />
      <TextAreaField
        defaultValue={terms.declaredDebts}
        label={screenCopy.debt.declaredTitle}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="declaredDebts"
      />
      <TextField
        defaultValue={terms.source}
        label={copy.lot.source}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="source"
      />
    </>
  );
}

function AcceptanceFields({ terms }: SaleTermsFieldsProps): ReactNode {
  return (
    <>
      <FieldRow>
        <SelectField
          defaultValue={terms.financingAcceptance}
          label={screenCopy.saleTerms.financingAcceptance}
          name="financing"
          options={acceptanceOptions}
        />
        <SelectField
          defaultValue={terms.fgtsAcceptance}
          label={screenCopy.saleTerms.fgtsAcceptance}
          name="fgts"
          options={acceptanceOptions}
        />
      </FieldRow>
      <SelectField
        defaultValue={terms.occupancy}
        label={screenCopy.saleTerms.occupancy}
        name="occupancy"
        options={occupancyOptions}
      />
    </>
  );
}

type SaleTermsFieldsProps = { terms: SaleTerms };

type SaleTermsFiguresProps = { terms: SaleTerms };

type SaleTermsHistoryProps = { history: ReadonlyArray<SaleTermsChange> };

type SaleTermsPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type StageFieldsProps = { number: number; stage: AuctionStage | null };
