import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { GroupBid } from "#source/application/bids.ts";
import type { FeedEntry } from "#source/application/board-moves.ts";
import type { ListFilter } from "#source/application/list-filter.ts";
import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { Activity, PurchaseGroup } from "#source/application/ports.ts";
import type { Lot } from "#source/domain/lot.ts";
import {
  activityLabel,
  bidStatusLabel,
  boardColumnLabel,
  boardRuleLabel,
  copy,
  decisionSubjectLabel,
  filteredCountText,
  linkKindLabel,
  lotFieldLabel,
  moveReasonLabel,
  outcomeLabel,
  propertyKindLabel,
  saleTermsPartLabel,
  saleTypeLabel,
} from "#source/adapters/http/copy.ts";
import {
  formatArea,
  formatDateTime,
  formatMoney,
  formatPercent,
} from "#source/adapters/http/format.ts";
import { enumValue } from "#source/adapters/http/forms.ts";
import { markup } from "#source/adapters/http/html.ts";
import { miniRuler } from "#source/adapters/http/views/ruler.ts";
import { isFiltering } from "#source/application/list-filter.ts";
import { LinkKind } from "#source/application/opportunities.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { isAboveCeiling } from "#source/domain/bid.ts";
import { boardColumnNamed, boardColumns, MoveReason } from "#source/domain/board.ts";
import { DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { LotField, PropertyKind } from "#source/domain/lot.ts";
import { SaleTermsPart } from "#source/domain/sale-terms.ts";

export function opportunitiesBody(
  group: PurchaseGroup,
  list: FilteredList,
  feed: readonly FeedEntry[],
): SafeHtml {
  return markup`<div class="split">
    <section aria-labelledby="opportunities-title" class="stack">
      <div class="heading-row">
        <h1 id="opportunities-title">${group.name}</h1>
        <a class="button button-quiet" href="/groups/${group.id}/opportunities/new"
          >${copy.addOpportunity}</a
        >
      </div>
      ${list.totalCount === 0 ? markup`<p class="empty">${copy.emptyOpportunities}</p>` : filteredLots(group, list)}
    </section>
    <aside aria-labelledby="activity-title" class="panel">
      <h2 id="activity-title">${copy.activityTitle}</h2>
      ${activityList(group, feed)}
    </aside>
  </div>`;
}

function filteredLots(group: PurchaseGroup, list: FilteredList): SafeHtml {
  const isFiltered = isFiltering(list.filter);
  return markup`${filterPanel(group, list.filter)}
    ${isFiltered ? markup`<p class="muted">${filteredCountText(list.items.length, list.totalCount)}</p>` : ""}
    ${
      list.items.length === 0
        ? markup`<p class="empty">${copy.emptyFilteredLots}</p>`
        : markup`<ul class="lots">
          ${list.items.map((item) => lotRow(item))}
        </ul>`
    }`;
}

function filterPanel(group: PurchaseGroup, filter: ListFilter): SafeHtml {
  return markup`<details class="panel"${isFiltering(filter) ? " open" : ""}>
    <summary>${copy.filterLots}</summary>
    <form action="/groups/${group.id}" class="form form-inline" method="get">
      <div class="field">
        <label for="filter-column">${copy.boardColumn}</label>
        <select id="filter-column" name="column">
          <option value="">${copy.anyColumn}</option>
          ${boardColumns().map(
            (column) =>
              markup`<option${filter.column === column ? " selected" : ""} value="${column}">${boardColumnLabel(column)}</option>`,
          )}
        </select>
      </div>
      <div class="field">
        <label for="filter-kind">${copy.kind}</label>
        <select id="filter-kind" name="kind">
          <option value="">${copy.anyKind}</option>
          ${Object.values(PropertyKind).map(
            (kind) =>
              markup`<option${filter.kind === kind ? " selected" : ""} value="${kind}">${propertyKindLabel(kind)}</option>`,
          )}
        </select>
      </div>
      <div class="field">
        <label for="filter-city">${copy.city}</label>
        <input id="filter-city" name="city" type="text" value="${filter.city}" />
      </div>
      <label class="check"
        ><input${filter.isAwaitingMyVote ? " checked" : ""} name="awaitingMyVote" type="checkbox" value="true" />
        ${copy.awaitingMyVote}</label
      >
      <div class="heading-row">
        <button class="button" type="submit">${copy.applyFilters}</button>
        <a class="button button-quiet" href="/groups/${group.id}">${copy.clearFilters}</a>
      </div>
    </form>
  </details>`;
}

export function boardBody(group: PurchaseGroup, items: readonly OpportunityListItem[]): SafeHtml {
  return markup`<h1>${group.name}</h1>
    <div class="board">
      ${boardColumns().map(
        (column) =>
          markup`<section class="board-column">
            <h2>${boardColumnLabel(column)}</h2>
            <p class="muted">${boardRuleLabel(column)}</p>
            <ul class="cards">
              ${items
                .filter((item) => item.opportunity.boardColumn === column)
                .map(
                  (item) =>
                    markup`<li class="card">
                      <a href="/opportunities/${item.opportunity.id}">${title(item)}</a>${miniRuler(
                        item.analysis,
                      )}
                    </li>`,
                )}
            </ul>
          </section>`,
      )}
    </div>`;
}

function lotRow(item: OpportunityListItem): SafeHtml {
  const { lot } = item.opportunity;
  const action = `/opportunities/${item.opportunity.id}/votes`;
  return markup`<li class="lot">
    <div class="lot-main">
      <a class="lot-title" href="/opportunities/${item.opportunity.id}">${title(item)}</a>
      <p class="muted">${factsText(lot)}</p>
      <p>
        ${lot.priceInCents == null ? copy.pricePending : formatMoney(lot.priceInCents)}
        ${
          lot.discountInBasisPoints == null
            ? ""
            : markup`<span class="muted">${copy.discount} ${formatPercent(lot.discountInBasisPoints)}</span>`
        }${
          item.opportunity.isInLatestList
            ? ""
            : markup` <span class="badge">${copy.latestListMissing}</span>`
        }
      </p>
      ${miniRuler(item.analysis)}
    </div>
    <div class="lot-side">
      <p class="label">
        ${copy.triage}: ${outcomeLabel(item.triage.outcome)} ·
        ${boardColumnLabel(item.opportunity.boardColumn)}
      </p>
      <form action="${action}" class="vote-form" method="post">
        <input name="subject" type="hidden" value="${DecisionSubject.TRIAGE}" />
        <button
          class="button"
          data-selected="${item.myTriageChoice === VoteChoice.FOR}"
          name="choice"
          type="submit"
          value="${VoteChoice.FOR}"
        >
          ${copy.triageAnalyze}
        </button>
        <button
          class="button button-quiet"
          data-selected="${item.myTriageChoice === VoteChoice.AGAINST}"
          name="choice"
          type="submit"
          value="${VoteChoice.AGAINST}"
        >
          ${copy.triageDiscard}
        </button>
      </form>
    </div>
  </li>`;
}

function factsText(lot: Lot): string {
  const place = [lot.district, lot.city ?? copy.locationPending]
    .filter((part) => part.length > 0)
    .join(", ");
  return [
    `${place} - ${lot.state}`,
    lot.saleType == null ? "" : saleTypeLabel(lot.saleType),
    formatArea(lot.privateAreaInSquareDecimeters),
  ]
    .filter((part) => part.length > 0)
    .join(" · ");
}

function title(item: OpportunityListItem): string {
  const { lot } = item.opportunity;
  return `${propertyKindLabel(lot.kind)} · ${lot.address}`;
}

function activityList(group: PurchaseGroup, feed: readonly FeedEntry[]): SafeHtml {
  if (feed.length === 0) {
    return markup`<p class="muted">${copy.emptyActivity}</p>`;
  }
  return markup`<ol class="activity">
    ${feed.map(
      (entry) =>
        markup`<li>
          <span>${activityLabel(entry.activity.kind)}</span>
          ${entry.opportunity == null ? "" : markup`<a href="/opportunities/${entry.opportunity.id}">${entry.opportunity.lot.address}</a>`}
          <span>${activityDetail(entry.activity)}</span>
          <span class="muted">${formatDateTime(entry.activity.createdAt)}</span>
          ${entry.canUndo ? undoForm(group, entry) : ""}
        </li>`,
    )}
  </ol>`;
}

function undoForm(group: PurchaseGroup, entry: FeedEntry): SafeHtml {
  return markup`<form action="/opportunities/${entry.activity.opportunityId ?? ""}/move/undo" class="inline-form" method="post">
    <input name="back" type="hidden" value="/groups/${group.id}" />
    <button class="button button-quiet" type="submit">${copy.undo}</button>
  </form>`;
}

export function newOpportunityBody(group: PurchaseGroup): SafeHtml {
  return markup`<h1>${copy.addOpportunity}</h1>
<form action="/groups/${group.id}/opportunities" class="panel form" method="post">
<label for="lot-address">${copy.address}</label><input id="lot-address" name="address" required type="text">
<label for="lot-district">${copy.district}</label><input id="lot-district" name="district" type="text">
<label for="lot-city">${copy.city}</label><input id="lot-city" name="city" type="text">
<label for="lot-state">${copy.states}</label><input id="lot-state" maxlength="2" name="state" required type="text">
<label for="lot-kind">${copy.kinds}</label><select id="lot-kind" name="kind">${Object.values(PropertyKind).map((kind) => markup`<option value="${kind}">${propertyKindLabel(kind)}</option>`)}</select>
<label for="lot-sale-type">${copy.saleTypes}</label><select id="lot-sale-type" name="saleType">${Object.values(SaleType).map((saleType) => markup`<option value="${saleType}">${saleTypeLabel(saleType)}</option>`)}</select>
<label for="lot-price">${copy.price}</label><input id="lot-price" inputmode="decimal" name="price" type="text">
<label for="lot-appraisal">${copy.appraisal}</label><input id="lot-appraisal" inputmode="decimal" name="appraisal" type="text">
<label for="lot-link">${copy.link}</label><input id="lot-link" name="link" type="url">
<label for="lot-description">${copy.description}</label><textarea id="lot-description" name="description"></textarea>
<button class="button" type="submit">${copy.save}</button>
</form>`;
}

function activityDetail(activity: Activity): string {
  const reasonText = String(activity.detail["reason"] ?? "");
  const reason = enumValue(Object.values(MoveReason), reasonText);
  const destination = boardColumnNamed(String(activity.detail["to"] ?? ""));
  const subject = enumValue(
    Object.values(DecisionSubject),
    String(activity.detail["subject"] ?? ""),
  );
  const parts = [
    destination == null ? "" : boardColumnLabel(destination),
    reason == null ? reasonText : moveReasonLabel(reason),
    subject == null ? "" : decisionSubjectLabel(subject),
    listedLabels(String(activity.detail["fields"] ?? ""), Object.values(LotField), lotFieldLabel),
    listedLabels(
      String(activity.detail["parts"] ?? ""),
      Object.values(SaleTermsPart),
      saleTermsPartLabel,
    ),
    listedLabels(
      String(activity.detail["documents"] ?? ""),
      Object.values(LinkKind),
      linkKindLabel,
    ),
  ];
  return [parts, [countsText(activity)]]
    .flat()
    .filter((part) => part.length > 0)
    .join(" · ");
}

function countsText(activity: Activity): string {
  const count = (key: string): number => Number(activity.detail[key] ?? 0);
  switch (activity.kind) {
    case ActivityKind.BID_RECORDED:
    case ActivityKind.BID_UNDONE:
    case ActivityKind.CARD_MOVED:
    case ActivityKind.DOCUMENTS_CHANGED:
    case ActivityKind.LOT_CHANGED:
    case ActivityKind.LOT_CREATED:
    case ActivityKind.SALE_TERMS_CHANGED:
    case ActivityKind.VOTE_CAST: {
      return "";
    }
    case ActivityKind.DAILY_RUN: {
      return [
        `${copy.lotsChecked}: ${String(count("checked"))}`,
        `${copy.cardsMoved}: ${String(count("moved"))}`,
        `${copy.criticalTasksOpen}: ${String(count("criticalTasks"))}`,
      ].join(" · ");
    }
    case ActivityKind.LIST_IMPORTED: {
      return [
        `${copy.lotsCreated}: ${String(count("created"))}`,
        `${copy.lotsChanged}: ${String(count("changed"))}`,
        `${copy.lotsDelisted}: ${String(count("delisted"))}`,
        `${copy.lotsSkipped}: ${String(count("skipped"))}`,
        String(activity.detail["origin"] ?? ""),
      ].join(" · ");
    }
  }
}

function listedLabels<T extends string>(
  text: string,
  members: readonly T[],
  label: (member: T) => string,
): string {
  const names: string[] = [];
  for (const word of text.split(" ")) {
    const member = enumValue(members, word);
    if (member == null) {
      continue;
    }
    names.push(label(member));
  }
  return names.join(", ");
}

export function bidsBody(bids: readonly GroupBid[]): SafeHtml {
  if (bids.length === 0) {
    return markup`<h1>${copy.bids}</h1><p class="empty">${copy.emptyBids}</p>`;
  }
  return markup`<h1>${copy.bids}</h1>
    <table class="sheet">
      <thead>
        <tr>
          <th scope="col">${copy.lotPage}</th>
          <th class="number" scope="col">${copy.bidAmount}</th>
          <th scope="col">${copy.bidStatus}</th>
          <th scope="col">${copy.bidder}</th>
          <th class="number" scope="col">${copy.myShare}</th>
          <th class="number" scope="col">${copy.ceiling}</th>
          <th class="number" scope="col">${copy.profit}</th>
        </tr>
      </thead>
      <tbody>
        ${bids.map(
          (item) => markup`<tr>
            <th scope="row"><a href="/opportunities/${item.opportunity.id}">${item.opportunity.lot.address}</a></th>
            <td class="number" data-label="${copy.bidAmount}">${formatMoney(item.bid.amountInCents)}</td>
            <td data-label="${copy.bidStatus}">${bidStatusLabel(item.bid.status)}${isAboveCeiling(item.bid.amountInCents, item.bid.ceilingInCents) ? markup` <span class="badge">${copy.bidAboveCeiling}</span>` : ""}</td>
            <td data-label="${copy.bidder}">${item.bidderName ?? copy.bidderPending}</td>
            <td class="number" data-label="${copy.myShare}">${myShareText(item)}</td>
            <td class="number" data-label="${copy.ceiling}">${formatMoney(item.bid.ceilingInCents)}</td>
            <td class="number" data-label="${copy.profit}">${formatMoney(item.bid.profitInCents)}</td>
          </tr>`,
        )}
      </tbody>
    </table>`;
}

function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return copy.outsideDeal;
  }
  return item.myShareInCents == null ? copy.calculationPending : formatMoney(item.myShareInCents);
}

type FilteredList = {
  filter: ListFilter;
  items: readonly OpportunityListItem[];
  totalCount: number;
};
