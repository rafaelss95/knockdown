import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { GroupBid } from "#source/contract/shared.ts";
import { loadBids } from "#source/client/api/groups.ts";
import { Badge } from "#source/client/components/badge.tsx";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import {
  bidStatusLabel,
  bidsSubtitle,
  bidsWarning,
  copy,
  lotCode,
  paymentLabel,
  propertyKindLabel,
} from "#source/client/copy.ts";
import { currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { formatArea, formatDateTime, formatMoney, formatPercent } from "#source/client/format.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { SelectGroupPanel } from "#source/client/parts/select-group.tsx";
import { bidStatusTone } from "#source/client/parts/tone.ts";
import { lotPath } from "#source/client/paths.ts";
import { BidStatus } from "#source/domain/bid.ts";

const VIEW_KEY = "bids-view";

enum BidsLayout {
  CARDS = "cards",
  LIST = "list",
  TABLE = "table",
}
const BASIS_POINTS = 10_000;

export function BidsScreen(): JSX.Element {
  usePageTitle(() => copy.bids);
  const groupId = createMemo(() => currentGroupId() ?? storedGroupId());
  const view = createMemo(async () => loadBids(groupId() ?? ""));
  const [mode, setMode] = createSignal(storedView());
  const choose = (next: string): void => {
    setMode(next);
    window.localStorage.setItem(VIEW_KEY, next);
  };
  return (
    <Show when={groupId() != null} fallback={<SelectGroupPanel />}>
      <BidsBody bids={view().bids} mode={mode()} onChoose={choose} />
    </Show>
  );
}

function BidsBody(props: BodyProps): JSX.Element {
  const above = () => props.bids.filter((item) => isPlannedAbove(item.bid));
  return (
    <article class="page bids" data-view={props.mode}>
      <header class="bids-header">
        <div class="bids-title-row">
          <h1 class="page-title">{copy.bids}</h1>
          <button class="button example" title={copy.bidsRegisterGap} type="button">
            {copy.bidsRegister}
          </button>
        </div>
        <p class="muted">
          {bidsSubtitle(props.bids.length, above().length)}
          <span class="bids-wide"> · {copy.bidsNever}</span>
        </p>
        <div class="view-switch">
          <Button onClick={() => props.onChoose(BidsLayout.TABLE)} tone={ButtonTone.SECONDARY}>
            {copy.bidsTable}
          </Button>
          <Button onClick={() => props.onChoose(BidsLayout.CARDS)} tone={ButtonTone.SECONDARY}>
            {copy.bidsCards}
          </Button>
        </div>
      </header>
      <Show when={props.bids.length > 0} fallback={<p class="empty">{copy.emptyBids}</p>}>
        <ul class="bids-list">
          <For each={props.bids}>
            {(item) => (
              <li>
                <BidList item={item} />
              </li>
            )}
          </For>
        </ul>
        <BidColumn bids={props.bids} layout={BidsLayout.TABLE} />
        <BidColumn bids={props.bids} layout={BidsLayout.CARDS} />
        <Show when={above()[0]}>
          {(item) => (
            <p class="bids-warning">
              {bidsWarning(
                lotCode(item().opportunity.lot.sourceIdentifier ?? ""),
                formatMoney(item().bid.amountInCents),
              )}{" "}
              <a href={lotPath(item().opportunity.id)}>{copy.bidsOpenLot}</a>
            </p>
          )}
        </Show>
      </Show>
      <section class="card bids-wide example">
        <h2>{copy.bidsSnapshot}</h2>
        <p>{copy.bidsExampleSnapshot}</p>
        <p>{copy.bidsReview}</p>
      </section>
      <section class="card bids-wide">
        <h2>{copy.bidsHowTitle}</h2>
        <p>{copy.bidsHow}</p>
      </section>
    </article>
  );
}

function BidColumn(props: ColumnProps): JSX.Element {
  if (props.layout === BidsLayout.TABLE) {
    return (
      <div class="bids-table card" data-surface="true">
        <div class="bids-row bids-head">
          <span>{copy.lot}</span>
          <span>{copy.bidsGroupValue}</span>
          <span>{copy.myShare}</span>
          <span>{copy.bidder}</span>
          <span>{copy.bidsMyPart}</span>
          <span>{copy.bidStatus}</span>
        </div>
        <For each={props.bids}>{(item) => <BidTable item={item} />}</For>
      </div>
    );
  }
  const cards = props.layout === BidsLayout.CARDS;
  return (
    <ul class={cards ? "bids-cards" : "bids-list"}>
      <For each={props.bids}>
        {(item) => <li>{cards ? <BidCards item={item} /> : <BidList item={item} />}</li>}
      </For>
    </ul>
  );
}

function BidList(props: ItemProps): JSX.Element {
  const bid = () => props.item.bid;
  const lot = () => props.item.opportunity.lot;
  return (
    <article class="card">
      <div class="bids-top">
        <a href={lotPath(props.item.opportunity.id)}>{lotCode(lot().sourceIdentifier ?? "")}</a>
        <Badge tone={bidStatusTone(bid().status)}>{bidStatusLabel(bid().status)}</Badge>
      </div>
      <p>{place(props.item)}</p>
      <p class="muted">{stageLine(bid())}</p>
      <p>
        {copy.bidder}: {props.item.bidderName ?? copy.bidderPending} · {copy.bidsMyPart}:{" "}
        {share(props.item)}
      </p>
      <p>
        {copy.bidsDeposit}: {moneyOrDash(bid().depositInCents)} · {pay(bid())}
      </p>
      <div class="bids-figures">
        <p>
          <span class="muted">{copy.bidsGroupValue}</span>
          <span class="number">{formatMoney(bid().amountInCents)}</span>
        </p>
        <p>
          <span class="muted">{copy.myShare}</span>
          <span class="number">{moneyOrDash(props.item.myShareInCents)}</span>
        </p>
      </div>
      <p class="muted">
        {copy.bidsRecorded} {stamp(bid())} {copy.dossierBy}{" "}
        {props.item.bidderName ?? copy.bidderPending}
      </p>
      <p class="muted">{note(bid())}</p>
    </article>
  );
}

function BidTable(props: ItemProps): JSX.Element {
  const bid = () => props.item.bid;
  const lot = () => props.item.opportunity.lot;
  return (
    <div class="bids-row">
      <div>
        <a href={lotPath(props.item.opportunity.id)}>{lotCode(lot().sourceIdentifier ?? "")}</a>
        <p>{place(props.item)}</p>
        <p class="muted">{stageLine(bid())}</p>
        <p class="muted">
          {copy.bidsDeposit} {moneyOrDash(bid().depositInCents)} · {pay(bid())}
        </p>
      </div>
      <span class="number">{formatMoney(bid().amountInCents)}</span>
      <span class="number">{moneyOrDash(props.item.myShareInCents)}</span>
      <span>{props.item.bidderName ?? copy.bidderPending}</span>
      <span class="number">{share(props.item)}</span>
      <Badge tone={bidStatusTone(bid().status)}>{bidStatusLabel(bid().status)}</Badge>
    </div>
  );
}

function BidCards(props: ItemProps): JSX.Element {
  const bid = () => props.item.bid;
  const lot = () => props.item.opportunity.lot;
  return (
    <article class="card">
      <div class="bids-top">
        <a href={lotPath(props.item.opportunity.id)}>{lotCode(lot().sourceIdentifier ?? "")}</a>
        <span class="muted">{stageLine(bid())}</span>
      </div>
      <p>{place(props.item)}</p>
      <p>
        <span class="muted">{copy.bidsGroupValue}</span>{" "}
        <span class="number">{formatMoney(bid().amountInCents)}</span>
      </p>
      <p>
        <span class="muted">{copy.myShare}</span>{" "}
        <span class="number">{moneyOrDash(props.item.myShareInCents)}</span>
      </p>
      <p>
        <span class="muted">{copy.bidder}</span> {props.item.bidderName ?? copy.bidderPending}
      </p>
    </article>
  );
}

function place(item: GroupBid): string {
  const lot = item.opportunity.lot;
  if (lot.kind == null) {
    return lot.address;
  }
  return [
    propertyKindLabel(lot.kind),
    formatArea(lot.privateAreaInSquareDecimeters),
    lot.district ?? "",
  ]
    .filter((part) => part.length > 0)
    .join(" · ");
}

function stageLine(bid: StoredBid): string {
  return bid.stageNumber == null ? copy.blankChoice : `${bid.stageNumber}ª praça`;
}

function share(item: GroupBid): string {
  if (item.myShareInCents == null || item.bid.amountInCents === 0) {
    return copy.blankChoice;
  }
  return formatPercent(Math.round((item.myShareInCents / item.bid.amountInCents) * BASIS_POINTS));
}

function pay(bid: StoredBid): string {
  return bid.paymentMethod == null ? copy.bidsCash : paymentLabel(bid.paymentMethod);
}

function stamp(bid: StoredBid): string {
  return bid.createdAt == null ? copy.blankChoice : formatDateTime(bid.createdAt);
}

function note(bid: StoredBid): string {
  if (isPlannedAbove(bid)) {
    return `${copy.bidsAbove} (${formatMoney(bid.ceilingInCents)})`;
  }
  if (bid.status === BidStatus.PLANNED && bid.ceilingInCents != null) {
    return copy.bidsBelow;
  }
  if (bid.status === BidStatus.WON) {
    return copy.bidsWon;
  }
  return bidStatusLabel(bid.status);
}

function moneyOrDash(amount: number | null): string {
  const money = formatMoney(amount);
  return money.length > 0 ? money : "—";
}

function isPlannedAbove(bid: StoredBid): boolean {
  return (
    bid.status === BidStatus.PLANNED &&
    bid.ceilingInCents != null &&
    bid.amountInCents > bid.ceilingInCents
  );
}

function storedView(): string {
  return window.localStorage.getItem(VIEW_KEY) === BidsLayout.CARDS
    ? BidsLayout.CARDS
    : BidsLayout.TABLE;
}

type StoredBid = GroupBid["bid"];

type ColumnProps = {
  bids: readonly GroupBid[];
  layout: BidsLayout;
};

type BodyProps = {
  bids: readonly GroupBid[];
  mode: string;
  onChoose: (mode: string) => void;
};

type ItemProps = {
  item: GroupBid;
};
