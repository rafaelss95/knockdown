import type { JSX } from "@solidjs/web";
import { useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { GroupLotsView } from "#source/contract/api.ts";
import type { OpportunityListItem } from "#source/contract/shared.ts";
import { loadGroupLots } from "#source/client/api/groups.ts";
import { Badge } from "#source/client/components/badge.tsx";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import { Card } from "#source/client/components/card.tsx";
import {
  confirmedCount,
  copy,
  daysLeft,
  lotsShowing,
  lotsSubtitle,
  propertyKindLabel,
  returnPhrase,
  stagePhrase,
  todaySummary,
  verdictLabel,
} from "#source/client/copy.ts";
import { currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import {
  formatArea,
  formatDateTime,
  formatMoney,
  formatPercent,
  formatShortDate,
} from "#source/client/format.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { SelectGroupPanel } from "#source/client/parts/select-group.tsx";
import { verdictTone } from "#source/client/parts/tone.ts";
import { groupPath, importsPath, lotPath, lotsPath } from "#source/client/paths.ts";
import { ListQueryName } from "#source/contract/list-query.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { RecordAlert } from "#source/domain/record-reading.ts";
import { TaskKind } from "#source/domain/tasks.ts";
import { Verdict } from "#source/domain/verdict.ts";

const VIEW_KEY = "lots-view";
const WIDE_QUERY = "(min-width: 80rem)";
const verdicts = [Verdict.WORTHWHILE, Verdict.BELOW_TARGET, Verdict.AT_RISK, Verdict.LOSS] as const;
const kinds = [PropertyKind.APARTMENT, PropertyKind.HOUSE, PropertyKind.LAND] as const;
const auctionWindows = [
  { days: "7", label: copy.auctionWindow7 },
  { days: "15", label: copy.auctionWindow15 },
  { days: "30", label: copy.auctionWindow30 },
] as const;
const priceCaps = [
  { label: copy.filterPrice80, value: "80000" },
  { label: copy.filterPrice120, value: "120000" },
  { label: copy.filterPrice200, value: "200000" },
] as const;
const exampleCounts = [
  { name: copy.lotsNewCount, value: copy.exampleNew },
  { name: copy.lotsChangedCount, value: copy.exampleChanged },
  { name: copy.lotsDelistedCount, value: copy.exampleRemoved },
  { name: copy.lotsRejectedCount, value: copy.exampleRejected },
] as const;
const exampleAlerts = [copy.exampleAlertPrice, copy.exampleAlertTerms, copy.exampleAlertDocument];
const legends = [copy.legendPlanned, copy.legendPlaced, copy.legendWon, copy.legendWithdrawn];

export function LotsScreen(): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  usePageTitle(() => copy.lots);
  const groupId = createMemo(() => currentGroupId() ?? storedGroupId());
  const view = createMemo(async () =>
    loadGroupLots(groupId() ?? "", new URLSearchParams(location.search)),
  );
  const [mode, setMode] = createSignal(storedView());
  const chooseView = (next: string): void => {
    setMode(next);
    window.localStorage.setItem(VIEW_KEY, next);
  };
  const apply = (event: SubmitEvent): void => {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.target as HTMLFormElement)) {
      if (typeof value === "string" && value.length > 0) {
        query.append(name, value);
      }
    }
    navigate(query.size > 0 ? `${lotsPath()}?${query}` : lotsPath());
  };
  return (
    <Show when={groupId() != null} fallback={<SelectGroupPanel />}>
      <LotsBody
        mode={mode()}
        onApply={apply}
        onChooseView={chooseView}
        search={location.search}
        isWide={readWide()}
        view={view()}
      />
    </Show>
  );
}

function LotsBody(props: LotsBodyProps): JSX.Element {
  const digest = () => props.view.digest;
  const laterCount = () =>
    digest()?.worthwhile.filter((lot) => lot.laterStageNumber != null).length ?? 0;
  const query = () => new URLSearchParams(props.search);
  const searched = () => (query().get(ListQueryName.DISTRICT) ?? "").length > 0;
  const items = () => props.view.list.page.items;
  const showTable = () => props.mode === "table" && props.isWide;
  return (
    <article class="page lots" data-view={props.mode}>
      <header class="page-header">
        <div>
          <h1 class="page-title">{copy.lots}</h1>
          <p class="muted">
            {lotsSubtitle(
              props.view.list.totalCount,
              digest()?.worthwhile.length ?? 0,
              digest()?.belowTargetCount ?? 0,
              digest()?.auctions.length ?? 0,
            )}
          </p>
        </div>
        <div class="page-header-actions">
          <div class="view-switch" role="group" aria-label={copy.layoutChoice}>
            <Button onClick={() => props.onChooseView("table")} tone={ButtonTone.SECONDARY}>
              {copy.tableView}
            </Button>
            <Button onClick={() => props.onChooseView("cards")} tone={ButtonTone.SECONDARY}>
              {copy.cardsView}
            </Button>
          </div>
          <Button href={groupPath()} tone={ButtonTone.SECONDARY}>
            {copy.saveGroupTarget}
          </Button>
        </div>
      </header>
      <section class="lots-summary">
        <p class="label">{copy.lotsToday}</p>
        <p>
          {todaySummary(
            digest()?.worthwhile.length ?? 0,
            laterCount(),
            digest()?.belowTargetCount ?? 0,
            props.isWide,
          )}
        </p>
        <p class="muted">{auctionLine(digest(), props.isWide)}</p>
      </section>
      <label class="field">
        <span class="field-label">{copy.filterSearch}</span>
        <input
          class="search-field"
          form="lot-filters"
          name={ListQueryName.DISTRICT}
          placeholder={copy.filterSearch}
          value={query().get(ListQueryName.DISTRICT) ?? ""}
        />
      </label>
      <div class="lots-chips">
        <a class="chip" href={lotsPath()}>
          {copy.filterVerdictAll}
        </a>
        <a class="chip" href={withQuery(query(), ListQueryName.AUCTION_DAYS, "7")}>
          {copy.filterWeek}
        </a>
        <a class="chip" href={withQuery(query(), ListQueryName.BEDROOMS, "2")}>
          {copy.filterTwoBedrooms}
        </a>
      </div>
      <ChangePanel feed={props.view.feed ?? []} />
      <div class="example" data-example="true">
        <p>
          <strong>{copy.automationPaused}:</strong>{" "}
          {props.isWide ? copy.automationPausedNote : copy.automationPausedShort}
        </p>
        <a href={groupPath()}>{props.isWide ? copy.saveTarget : copy.saveGroupTarget}</a>
      </div>
      <ul class="lots-legend">
        <For each={legends}>{(legend) => <li class="example">{legend}</li>}</For>
      </ul>
      <p class="muted">{copy.lotsSortBy}</p>
      <div class="lots-layout">
        <aside class="filter-rail">
          <FilterForm onSubmit={props.onApply} search={props.search} />
        </aside>
        <div class="stack">
          <Show
            when={items().length > 0}
            fallback={
              <p class="empty">{searched() ? copy.lotsEmptySearch : copy.emptyOpportunities}</p>
            }
          >
            <Show
              when={showTable()}
              fallback={
                <ul class="lot-cards">
                  <For each={items()}>{(item) => <LotCard item={item} />}</For>
                </ul>
              }
            >
              <LotTable items={items()} />
            </Show>
          </Show>
          <Show when={searched() && items().length === 0}>
            <p class="muted">{copy.lotsEmptySearchHelp}</p>
            <a href={lotsPath()}>{copy.clearSearch}</a>
          </Show>
          <p class="muted">
            {lotsShowing(items().length, props.view.list.matchCount ?? props.view.list.totalCount)}
          </p>
          <Show
            when={(props.view.list.page.pageNumber ?? 1) < (props.view.list.page.pageCount ?? 1)}
          >
            <a class="button" data-tone="secondary" href={nextPage(query(), props.view)}>
              {copy.lotsShowMore}
            </a>
          </Show>
        </div>
      </div>
    </article>
  );
}

function ChangePanel(props: ChangePanelProps): JSX.Element {
  return (
    <section class="lots-change">
      <div class="heading-row">
        <h2>{copy.activityTitle}</h2>
        <Show
          when={props.feed.length > 0}
          fallback={
            <p class="example" data-example="true">
              {copy.lotsAutomaticImport}
            </p>
          }
        >
          <p class="muted">{formatDateTime(props.feed[0]?.activity.createdAt ?? "")}</p>
        </Show>
      </div>
      <Show
        when={props.feed.length > 0}
        fallback={
          <div class="example" data-example="true">
            <p class="label">{copy.exampleMark}</p>
            <ul class="lots-counts">
              <For each={exampleCounts}>
                {(count) => (
                  <li>
                    <span class="number">{count.value}</span>
                    <span>{count.name}</span>
                  </li>
                )}
              </For>
            </ul>
            <ul>
              <For each={exampleAlerts}>{(alert) => <li>{alert}</li>}</For>
            </ul>
          </div>
        }
      >
        <ul>
          <For each={props.feed}>{(entry) => <li>{feedLine(entry)}</li>}</For>
        </ul>
      </Show>
      <a href={importsPath()}>{copy.lotsSeeWhatChanged}</a>
    </section>
  );
}

function FilterForm(props: FilterFormProps): JSX.Element {
  const query = () => new URLSearchParams(props.search);
  return (
    <form class="stack" id="lot-filters" onSubmit={props.onSubmit}>
      <div class="heading-row">
        <h2>{copy.filters}</h2>
        <a href={lotsPath()}>{copy.clearFilters}</a>
      </div>
      <fieldset class="stack">
        <legend class="label">{copy.verdict}</legend>
        <For each={verdicts}>
          {(verdict) => (
            <label>
              <input
                checked={query().getAll(ListQueryName.VERDICT).includes(verdict)}
                name={ListQueryName.VERDICT}
                type="checkbox"
                value={verdict}
              />{" "}
              {verdictLabel(verdict)}
            </label>
          )}
        </For>
      </fieldset>
      <fieldset class="stack">
        <legend class="label">{copy.auctionStage}</legend>
        <For each={auctionWindows}>
          {(window) => (
            <label>
              <input
                checked={query().get(ListQueryName.AUCTION_DAYS) === window.days}
                name={ListQueryName.AUCTION_DAYS}
                type="radio"
                value={window.days}
              />{" "}
              {window.label}
            </label>
          )}
        </For>
      </fieldset>
      <fieldset class="stack">
        <legend class="label">{copy.kind}</legend>
        <For each={kinds}>
          {(kind) => (
            <label>
              <input
                checked={query().getAll(ListQueryName.KIND).includes(kind)}
                name={ListQueryName.KIND}
                type="checkbox"
                value={kind}
              />{" "}
              {propertyKindLabel(kind)}
            </label>
          )}
        </For>
      </fieldset>
      <fieldset class="stack">
        <legend class="label">{copy.filterUpTo}</legend>
        <For each={priceCaps}>
          {(price) => (
            <label>
              <input
                checked={query().get(ListQueryName.MAXIMUM_PRICE) === price.value}
                name={ListQueryName.MAXIMUM_PRICE}
                type="radio"
                value={price.value}
              />{" "}
              {price.label}
            </label>
          )}
        </For>
      </fieldset>
      <Button isSubmit>{copy.applyFilters}</Button>
    </form>
  );
}

function LotTable(props: LotTableProps): JSX.Element {
  return (
    <div class="lot-table card" data-surface="true">
      <div class="table-head">
        <span>{copy.tableLot}</span>
        <span>{copy.tableBase}</span>
        <span class="number">{copy.maximumBid}</span>
        <span class="number">{copy.minimumBid}</span>
        <span>{copy.tableStage}</span>
        <span>{copy.tableRuler}</span>
      </div>
      <For each={props.items}>
        {(item) => (
          <div class="table-row">
            <LotIdentity item={item} />
            <div>
              <Badge tone={verdictTone(item.analysis.judgment.verdict)}>
                {verdictLabel(item.analysis.judgment.verdict)}
              </Badge>
              <p class="muted">{phraseOf(item)}</p>
            </div>
            <span class="number">{moneyOrDash(item.analysis.judgment.maximumBidInCents)}</span>
            <span class="number">{moneyOrDash(item.opportunity.lot.priceInCents)}</span>
            <span>{stageOf(item)}</span>
            <meter
              max={Math.max(item.analysis.judgment.targetReturnInBasisPoints ?? 1, 1)}
              min="0"
              value={Math.max(item.analysis.judgment.returnOnTotalCostInBasisPoints ?? 0, 0)}
            />
          </div>
        )}
      </For>
    </div>
  );
}

function LotCard(props: LotCardProps): JSX.Element {
  const lot = () => props.item.opportunity.lot;
  return (
    <li>
      <Card surface>
        <div class="heading-row">
          <a class="lot-title" href={lotPath(props.item.opportunity.id)}>
            {lotCode(props.item)} {lot().address}
          </a>
          <Badge tone={verdictTone(props.item.analysis.judgment.verdict)}>
            {verdictLabel(props.item.analysis.judgment.verdict)}
          </Badge>
        </div>
        <p>
          {propertyKindLabel(lot().kind)} {formatArea(lot().privateAreaInSquareDecimeters)}
        </p>
        <p class="muted">{identityMeta(props.item)}</p>
        <div class="metrics">
          <p class="metric-row">
            <span class="label">{copy.maximumBid}</span>
            <span class="number">
              {moneyOrDash(props.item.analysis.judgment.maximumBidInCents)}
            </span>
          </p>
          <p class="metric-row">
            <span class="label">{copy.lotsMinimum}</span>
            <span class="number">{moneyOrDash(lot().priceInCents)}</span>
          </p>
        </div>
        <p class="muted">{stageOf(props.item)}</p>
        <p>{phraseOf(props.item)}</p>
      </Card>
    </li>
  );
}

function LotIdentity(props: LotCardProps): JSX.Element {
  return (
    <div>
      <a class="lot-title" href={lotPath(props.item.opportunity.id)}>
        {lotCode(props.item)} {props.item.opportunity.lot.address}
      </a>
      <p>
        {propertyKindLabel(props.item.opportunity.lot.kind)}{" "}
        {formatArea(props.item.opportunity.lot.privateAreaInSquareDecimeters)}
      </p>
      <p class="muted">{identityMeta(props.item)}</p>
    </div>
  );
}

function auctionLine(digest: GroupLotsView["digest"] | undefined, isWide: boolean): string {
  const prefix = isWide ? `${copy.lotsWideAuctions}:` : `${copy.lotsSummaryAuctions}:`;
  if (digest == null || digest.auctions.length === 0) {
    return prefix;
  }
  return `${prefix} ${digest.auctions.map((auction) => auctionText(auction)).join(" · ")}`;
}

function auctionText(auction: GroupLotsView["digest"]["auctions"][number]): string {
  const when = auction.startsAt ?? formatShortDate(auction.startsOn);
  return `${auction.address} ${when}`;
}

function confirmedFields(item: OpportunityListItem): number {
  return (item.analysis.fields ?? []).filter((field) => field.current != null).length;
}

function identityMeta(item: OpportunityListItem): string {
  const total = item.analysis.fields?.length ?? 0;
  const place = placeOf(item);
  if (total === 0) {
    return place;
  }
  const confirmed = confirmedCount(confirmedFields(item), total);
  return place.length > 0 ? `${place} · ${confirmed}` : confirmed;
}

function feedLine(entry: GroupLotsView["feed"][number]): string {
  const name = entry.opportunity?.lot.sourceIdentifier ?? "";
  return `${entry.activity.kind} ${name}`.trim();
}

function lotCode(item: OpportunityListItem): string {
  const identifier = item.opportunity.lot.sourceIdentifier ?? "";
  return identifier.length > 0 ? `${copy.lot} ${identifier}` : copy.lot;
}

function moneyOrDash(amountInCents: number | null): string {
  const money = formatMoney(amountInCents);
  return money.length > 0 ? money : copy.lotsMissingAmount;
}

function nextPage(query: URLSearchParams, view: GroupLotsView): string {
  const next = new URLSearchParams(query);
  next.set(ListQueryName.PAGE, String(view.list.page.pageNumber + 1));
  return `${lotsPath()}?${next}`;
}

function phraseOf(item: OpportunityListItem): string {
  const analysis = item.analysis;
  if ((analysis.recordAlerts ?? []).some((entry) => entry.alert === RecordAlert.IDEAL_FRACTION)) {
    return copy.lotsPhraseIdealFraction;
  }
  if ((analysis.tasks ?? []).some((task) => task.kind === TaskKind.CHECK_PROPERTY_TAX)) {
    return copy.lotsPhraseMissingTax;
  }
  const judgment = analysis.judgment;
  const result = analysis.evaluation?.result ?? null;
  if (result == null || judgment.returnOnTotalCostInBasisPoints == null) {
    return judgment.missingInputs?.[0]?.label ?? copy.stagesPending;
  }
  return returnPhrase(
    formatPercent(judgment.returnOnTotalCostInBasisPoints),
    formatMoney(result.totalCostInCents),
    formatPercent(judgment.targetReturnInBasisPoints),
  );
}

function placeOf(item: OpportunityListItem): string {
  const lot = item.opportunity.lot;
  return [lot.district, lot.city, lot.state]
    .filter((part) => typeof part === "string" && part.length > 0)
    .join(", ");
}

function stageOf(item: OpportunityListItem): string {
  const stage = item.analysis.upcomingStage;
  if (stage == null) {
    return copy.stagesPending;
  }
  const when = stage.startsAt ?? formatShortDate(stage.startsOn);
  return stagePhrase(stage.stageNumber, when, daysLeft(stage.dayCount));
}

function readWide(): boolean {
  return window.matchMedia(WIDE_QUERY).matches;
}

function storedView(): string {
  return window.localStorage.getItem(VIEW_KEY) === "cards" ? "cards" : "table";
}

function withQuery(query: URLSearchParams, name: string, value: string): string {
  const next = new URLSearchParams(query);
  next.set(name, value);
  return `${lotsPath()}?${next}`;
}

type ChangePanelProps = {
  feed: GroupLotsView["feed"];
};

type FilterFormProps = {
  onSubmit: (event: SubmitEvent) => void;
  search: string;
};

type LotCardProps = {
  item: OpportunityListItem;
};

type LotsBodyProps = {
  isWide: boolean;
  mode: string;
  onApply: (event: SubmitEvent) => void;
  onChooseView: (next: string) => void;
  search: string;
  view: GroupLotsView;
};

type LotTableProps = {
  items: readonly OpportunityListItem[];
};
