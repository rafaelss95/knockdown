import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotPageView, SaleTermsRequest } from "#source/contract/api.ts";
import type { SaleTermsVersion } from "#source/contract/shared.ts";
import type { AuctionStage, SaleTerms, SaleTermsPart } from "#source/domain/sale-terms.ts";
import { saveSaleTerms } from "#source/client/api/lots.ts";
import {
  acceptanceLabel,
  copy,
  momentText,
  occupancyLabel,
  saleTermsPartLabel,
  stageLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import {
  centsToField,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  parseCents,
} from "#source/client/format.ts";
import { FormError, formText, formTexts, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import {
  Acceptance,
  emptySaleTerms,
  Occupancy,
  SaleTermsProblem,
  saleTermsChanges,
} from "#source/domain/sale-terms.ts";

const STAGE_ROW_COUNT = 3;

export function SaleTermsPanel(props: SaleTermsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const terms = (): SaleTerms => props.view.saleTerms;
  const stageRows = (): readonly (AuctionStage | null)[] =>
    Array.from({ length: STAGE_ROW_COUNT }, (_, index) => terms().stages[index] ?? null);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () => saveSaleTerms(props.view.opportunity.id, saleTermsFrom(form)));
  };
  return (
    <section aria-labelledby="sale-terms-title" class="panel">
      <h2 id="sale-terms-title">{copy.saleTerms}</h2>
      <Show when={props.view.saleTermsHistory.length > 0}>
        <SaleTermsFigures terms={terms()} />
      </Show>
      <details open={props.view.saleTermsHistory.length === 0}>
        <summary>{copy.changeSaleTerms}</summary>
        <form class="form" onSubmit={submit}>
          <label for="sale-auctioneer">{copy.auctioneer}</label>
          <input
            defaultValue={terms().auctioneer}
            id="sale-auctioneer"
            name="auctioneer"
            type="text"
          />
          <For each={stageRows()}>
            {(stage, index) => (
              <>
                <label for={`stage-date-${String(index())}`}>
                  {copy.stageDate} {index() + 1}
                </label>
                <input
                  defaultValue={stage?.startsOn ?? ""}
                  id={`stage-date-${String(index())}`}
                  name="stageDate"
                  type="date"
                />
                <label for={`stage-time-${String(index())}`}>{copy.stageTime}</label>
                <input
                  defaultValue={stage?.startsAt ?? ""}
                  id={`stage-time-${String(index())}`}
                  name="stageTime"
                  type="time"
                />
                <label for={`stage-price-${String(index())}`}>{copy.stagePrice}</label>
                <input
                  defaultValue={centsToField(stage?.minimumPriceInCents ?? null)}
                  id={`stage-price-${String(index())}`}
                  inputmode="decimal"
                  name="stagePrice"
                  type="text"
                />
              </>
            )}
          </For>
          <label for="sale-commission">{copy.commissionRule}</label>
          <input
            defaultValue={terms().commissionRule}
            id="sale-commission"
            name="commissionRule"
            type="text"
          />
          <label for="sale-payment">{copy.paymentRules}</label>
          <textarea defaultValue={terms().paymentRules} id="sale-payment" name="paymentRules" />
          <label for="sale-financing">{copy.financingAcceptance}</label>
          <AcceptanceSelect
            chosen={terms().financingAcceptance}
            id="sale-financing"
            name="financing"
          />
          <label for="sale-fgts">{copy.fgtsAcceptance}</label>
          <AcceptanceSelect chosen={terms().fgtsAcceptance} id="sale-fgts" name="fgts" />
          <label for="sale-occupancy">{copy.occupancy}</label>
          <select id="sale-occupancy" name="occupancy">
            <For each={Object.values(Occupancy)}>
              {(occupancy) => (
                <option selected={terms().occupancy === occupancy} value={occupancy}>
                  {occupancyLabel(occupancy)}
                </option>
              )}
            </For>
          </select>
          <label for="sale-debts">{copy.declaredDebts}</label>
          <textarea defaultValue={terms().declaredDebts} id="sale-debts" name="declaredDebts" />
          <label for="sale-source">{copy.source}</label>
          <input defaultValue={terms().source} id="sale-source" name="source" type="text" />
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
      </details>
      <Show when={props.view.saleTermsHistory.length > 0}>
        <SaleTermsHistory history={props.view.saleTermsHistory} />
      </Show>
    </section>
  );
}

export function SaleTermsFigures(props: SaleTermsFiguresProps): JSX.Element {
  return (
    <dl class="figures">
      <Figure label={copy.auctioneer} value={filledText(props.terms.auctioneer)} />
      <For each={props.terms.stages}>
        {(stage, index) => (
          <Figure
            label={`${copy.stageDate} ${String(index() + 1)}`}
            value={`${momentText(formatCalendarDate(stage.startsOn), stage.startsAt)} · ${formatMoney(stage.minimumPriceInCents)}`}
          />
        )}
      </For>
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

function Figure(props: FigureProps): JSX.Element {
  return (
    <div class="figure-item">
      <dt>{props.label}</dt>
      <dd>{props.value}</dd>
    </div>
  );
}

function AcceptanceSelect(props: AcceptanceSelectProps): JSX.Element {
  return (
    <select id={props.id} name={props.name}>
      <For each={Object.values(Acceptance)}>
        {(acceptance) => (
          <option selected={props.chosen === acceptance} value={acceptance}>
            {acceptanceLabel(acceptance)}
          </option>
        )}
      </For>
    </select>
  );
}

function SaleTermsHistory(props: SaleTermsHistoryProps): JSX.Element {
  const entries = (): readonly HistoryEntry[] => {
    const found: HistoryEntry[] = [];
    let previous = emptySaleTerms();
    for (const version of props.history) {
      found.push({ parts: saleTermsChanges(previous, version.terms), version });
      previous = version.terms;
    }
    return found.toReversed();
  };
  return (
    <details>
      <summary>{copy.saleTermsHistory}</summary>
      <ol class="stack">
        <For each={entries()}>
          {(entry) => (
            <li>
              <p>
                {formatDateTime(entry.version.createdAt)} · {entry.version.authorName} ·{" "}
                {entry.version.terms.source.length === 0
                  ? copy.sourcePending
                  : entry.version.terms.source}
              </p>
              <p class="muted">{stagesText(entry.version.terms)}</p>
              <p class="muted">
                {entry.parts.length === 0
                  ? copy.checkedAgain
                  : `${copy.changedParts}: ${entry.parts.map((part) => saleTermsPartLabel(part)).join(", ")}`}
              </p>
            </li>
          )}
        </For>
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
    .join(" · ");
}

function filledText(text: string): string {
  return text.trim().length === 0 ? copy.blankChoice : text;
}

function saleTermsFrom(form: FormData): SaleTermsRequest {
  const financingAcceptance = enumValue(Object.values(Acceptance), formText(form, "financing"));
  const fgtsAcceptance = enumValue(Object.values(Acceptance), formText(form, "fgts"));
  const occupancy = enumValue(Object.values(Occupancy), formText(form, "occupancy"));
  if (financingAcceptance == null || fgtsAcceptance == null || occupancy == null) {
    throw new FormError(["sale-terms"]);
  }
  return {
    auctioneer: formText(form, "auctioneer"),
    commissionRule: formText(form, "commissionRule"),
    declaredDebts: formText(form, "declaredDebts"),
    fgtsAcceptance,
    financingAcceptance,
    occupancy,
    paymentRules: formText(form, "paymentRules"),
    source: formText(form, "source"),
    stages: stagesFrom(form),
  };
}

function stagesFrom(form: FormData): AuctionStage[] {
  const prices = formTexts(form, "stagePrice");
  const times = formTexts(form, "stageTime");
  const stages: AuctionStage[] = [];
  for (const [index, date] of formTexts(form, "stageDate").entries()) {
    if (date.trim().length === 0) {
      continue;
    }
    const priceText = (prices[index] ?? "").trim();
    const minimumPriceInCents = priceText.length === 0 ? null : parseCents(priceText);
    if (priceText.length > 0 && minimumPriceInCents == null) {
      throw new FormError([SaleTermsProblem.STAGE_PRICE]);
    }
    const time = (times[index] ?? "").trim();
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
