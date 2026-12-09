import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { GroupBid } from "#source/application/bids.ts";
import type { FeedEntry } from "#source/application/board-moves.ts";
import type { ListFilter, ListPage } from "#source/application/list-filter.ts";
import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { PurchaseGroup } from "#source/application/ports.ts";
import {
  activityLabel,
  bidStatusLabel,
  boardColumnLabel,
  boardRuleLabel,
  copy,
  filteredCountText,
  pageText,
  outcomeLabel,
  propertyKindLabel,
  saleTypeLabel,
} from "#source/adapters/http/copy.ts";
import { formatDateTime, formatMoney, formatPercent } from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";
import { activityDetail } from "#source/adapters/http/views/activity.ts";
import { lotFactsText } from "#source/adapters/http/views/lot-summary.ts";
import { miniRuler } from "#source/adapters/http/views/ruler.ts";
import { isFiltering } from "#source/application/list-filter.ts";
import { isAboveCeiling } from "#source/domain/bid.ts";
import { boardColumns } from "#source/domain/board.ts";
import { DecisionOutcome, DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";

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
    ${isFiltered ? markup`<p class="muted">${filteredCountText(list.matchCount, list.totalCount)}</p>` : ""}
    ${
      list.page.items.length === 0
        ? markup`<p class="empty">${copy.emptyFilteredLots}</p>`
        : markup`<ul class="lots">
          ${list.page.items.map((item) => lotRow(item))}
        </ul>`
    }
    ${list.page.pageCount > 1 ? pageLinks(group, list) : ""}`;
}

function pageLinks(group: PurchaseGroup, list: FilteredList): SafeHtml {
  const { pageCount, pageNumber } = list.page;
  return markup`<nav aria-label="${copy.pages}" class="heading-row">
    ${pageNumber > 1 ? markup`<a class="button button-quiet" href="${pageHref(group, list.filter, pageNumber - 1)}">${copy.previousPage}</a>` : ""}
    <span class="muted">${pageText(pageNumber, pageCount)}</span>
    ${pageNumber < pageCount ? markup`<a class="button button-quiet" href="${pageHref(group, list.filter, pageNumber + 1)}">${copy.nextPage}</a>` : ""}
  </nav>`;
}

function pageHref(group: PurchaseGroup, filter: ListFilter, pageNumber: number): string {
  const query = new URLSearchParams();
  if (filter.column != null) {
    query.set("column", filter.column);
  }
  if (filter.kind != null) {
    query.set("kind", filter.kind);
  }
  if (filter.city.trim().length > 0) {
    query.set("city", filter.city);
  }
  if (filter.isAwaitingMyVote) {
    query.set("awaitingMyVote", "true");
  }
  query.set("page", String(pageNumber));
  return `/groups/${group.id}?${query.toString()}`;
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
      <p class="muted">${lotFactsText(lot)}</p>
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
      ${
        item.triage.outcome === DecisionOutcome.OPEN && item.waitingNames.length > 0
          ? markup`<p class="label">${copy.waitingFor}: ${item.waitingNames.join(", ")}</p>`
          : ""
      }
      <form action="${action}" class="vote-form" method="post">
        <input name="subject" type="hidden" value="${DecisionSubject.TRIAGE}" />
        <button
          class="button"
          aria-pressed="${String(item.myTriageChoice === VoteChoice.FOR)}"
          name="choice"
          type="submit"
          value="${VoteChoice.FOR}"
        >
          ${copy.triageAnalyze}
        </button>
        <button
          class="button button-quiet"
          aria-pressed="${String(item.myTriageChoice === VoteChoice.AGAINST)}"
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
  matchCount: number;
  page: ListPage<OpportunityListItem>;
  totalCount: number;
};
