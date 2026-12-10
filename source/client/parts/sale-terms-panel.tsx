import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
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
import { enumValue } from '#source/client/enums.ts';
import {
  centsToField,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  parseCents,
} from '#source/client/format.ts';
import { FormError, formText, formTexts, submittedForm } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import {
  Acceptance,
  emptySaleTerms,
  Occupancy,
  SaleTermsProblem,
  saleTermsChanges,
} from '#source/domain/sale-terms.ts';

const STAGE_ROW_COUNT = 3;

export function SaleTermsPanel(props: SaleTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const terms = (): SaleTerms => props.view.saleTerms;
  const stageRows: readonly (AuctionStage | null)[] = Array.from(
    { length: STAGE_ROW_COUNT },
    (_, index) => terms().stages[index] ?? null,
  );
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () => saveSaleTerms(props.view.opportunity.id, saleTermsFrom(form)));
  };
  return (
    <section aria-labelledby="sale-terms-title" className="panel">
      <h2 id="sale-terms-title">{copy.saleTerms}</h2>
      {props.view.saleTermsHistory.length > 0 ? <SaleTermsFigures terms={terms()} /> : null}
      <details open={props.view.saleTermsHistory.length === 0}>
        <summary>{copy.changeSaleTerms}</summary>
        <form className="form" key={contentKey(terms())} onSubmit={submit}>
          <label htmlFor="sale-auctioneer">{copy.auctioneer}</label>
          <input
            defaultValue={terms().auctioneer}
            id="sale-auctioneer"
            name="auctioneer"
            type="text"
          />
          {stageRows.map((stage, index) => (
            <Fragment key={contentKey(stage)}>
              <label htmlFor={`stage-date-${String(index)}`}>
                {copy.stageDate} {index + 1}
              </label>
              <input
                defaultValue={stage?.startsOn ?? ''}
                id={`stage-date-${String(index)}`}
                name="stageDate"
                type="date"
              />
              <label htmlFor={`stage-time-${String(index)}`}>{copy.stageTime}</label>
              <input
                defaultValue={stage?.startsAt ?? ''}
                id={`stage-time-${String(index)}`}
                name="stageTime"
                type="time"
              />
              <label htmlFor={`stage-price-${String(index)}`}>{copy.stagePrice}</label>
              <input
                defaultValue={centsToField(stage?.minimumPriceInCents ?? null)}
                id={`stage-price-${String(index)}`}
                inputMode="decimal"
                name="stagePrice"
                type="text"
              />
            </Fragment>
          ))}
          <label htmlFor="sale-commission">{copy.commissionRule}</label>
          <input
            defaultValue={terms().commissionRule}
            id="sale-commission"
            name="commissionRule"
            type="text"
          />
          <label htmlFor="sale-payment">{copy.paymentRules}</label>
          <textarea defaultValue={terms().paymentRules} id="sale-payment" name="paymentRules" />
          <label htmlFor="sale-financing">{copy.financingAcceptance}</label>
          <AcceptanceSelect
            chosen={terms().financingAcceptance}
            id="sale-financing"
            name="financing"
          />
          <label htmlFor="sale-fgts">{copy.fgtsAcceptance}</label>
          <AcceptanceSelect chosen={terms().fgtsAcceptance} id="sale-fgts" name="fgts" />
          <label htmlFor="sale-occupancy">{copy.occupancy}</label>
          <select defaultValue={terms().occupancy} id="sale-occupancy" name="occupancy">
            {Object.values(Occupancy).map((occupancy) => (
              <option key={occupancy} value={occupancy}>
                {occupancyLabel(occupancy)}
              </option>
            ))}
          </select>
          <label htmlFor="sale-debts">{copy.declaredDebts}</label>
          <textarea defaultValue={terms().declaredDebts} id="sale-debts" name="declaredDebts" />
          <label htmlFor="sale-source">{copy.source}</label>
          <input defaultValue={terms().source} id="sale-source" name="source" type="text" />
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
      </details>
      {props.view.saleTermsHistory.length > 0 ? (
        <SaleTermsHistory history={props.view.saleTermsHistory} />
      ) : null}
    </section>
  );
}

export function SaleTermsFigures(props: SaleTermsFiguresProps): ReactNode {
  return (
    <dl className="figures">
      <Figure label={copy.auctioneer} value={filledText(props.terms.auctioneer)} />
      {props.terms.stages.map((stage, index) => (
        <Figure
          key={contentKey(stage)}
          label={`${copy.stageDate} ${String(index + 1)}`}
          value={`${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)} · ${formatMoney(stage.minimumPriceInCents)}`}
        />
      ))}
      <Figure label={copy.commissionRule} value={filledText(props.terms.commissionRule)} />
      <Figure label={copy.paymentRules} value={filledText(props.terms.paymentRules)} />
      <Figure
        label={copy.financingAcceptance}
        value={acceptanceLabel(props.terms.financingAcceptance)}
      />
      <Figure label={copy.fgtsAcceptance} value={acceptanceLabel(props.terms.fgtsAcceptance)} />
      <Figure label={copy.occupancy} value={occupancyLabel(props.terms.occupancy)} />
      <Figure label={copy.declaredDebts} value={filledText(props.terms.declaredDebts)} />
      <Figure label={copy.source} value={filledText(props.terms.source)} />
    </dl>
  );
}

function Figure(props: FigureProps): ReactNode {
  return (
    <div className="figure-item">
      <dt>{props.label}</dt>
      <dd>{props.value}</dd>
    </div>
  );
}

function AcceptanceSelect(props: AcceptanceSelectProps): ReactNode {
  return (
    <select defaultValue={props.chosen} id={props.id} name={props.name}>
      {Object.values(Acceptance).map((acceptance) => (
        <option key={acceptance} value={acceptance}>
          {acceptanceLabel(acceptance)}
        </option>
      ))}
    </select>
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
    <details>
      <summary>{copy.saleTermsHistory}</summary>
      <ol className="stack">
        {entries.map((entry) => (
          <li key={contentKey(entry)}>
            <p>
              {formatDateTime(entry.version.createdAt)} · {entry.version.authorName} ·{' '}
              {entry.version.terms.source.length === 0
                ? copy.sourcePending
                : entry.version.terms.source}
            </p>
            <p className="muted">{stagesText(entry.version.terms)}</p>
            <p className="muted">
              {entry.parts.length === 0
                ? copy.checkedAgain
                : `${copy.changedParts}: ${entry.parts.map((part) => saleTermsPartLabel(part)).join(', ')}`}
            </p>
          </li>
        ))}
      </ol>
    </details>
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

type AcceptanceSelectProps = {
  chosen: Acceptance;
  id: string;
  name: string;
};

type FigureProps = {
  label: string;
  value: string;
};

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

type SaleTermsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
