import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { ImportSummary } from "#source/application/opportunities.ts";
import type { Person, PurchaseGroup } from "#source/application/ports.ts";
import { copy, propertyKindLabel, saleTypeLabel } from "#source/adapters/http/copy.ts";
import { centsToInput, basisPointsToInput } from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";

export function groupsBody(groups: readonly PurchaseGroup[]): SafeHtml {
  return markup`<h1>${copy.groups}</h1>
    ${
      groups.length === 0
        ? markup`<p class="empty">${copy.emptyGroups}</p>`
        : markup`<ul class="stack">
          ${groups.map(
            (group) =>
              markup`<li><a class="lot-title" href="/groups/${group.id}">${group.name}</a></li>`,
          )}
        </ul>`
    }
    <form action="/groups" class="panel form" method="post">
      <label for="group-name">${copy.groupName}</label>
      <input id="group-name" name="name" required type="text" />
      <button class="button" type="submit">${copy.createGroup}</button>
    </form>`;
}

export function settingsBody(group: PurchaseGroup, members: readonly Person[]): SafeHtml {
  const search = group.savedSearch;
  return markup`<h1>${group.name}</h1>
    <section aria-labelledby="members-title" class="panel">
      <h2 id="members-title">${copy.members}</h2>
      <ul class="stack">
        ${members.map(
          (member) =>
            markup`<li>${member.displayName} <span class="muted">${member.email}</span></li>`,
        )}
      </ul>
      <form action="/groups/${group.id}/members" class="form" method="post">
        <label for="member-email">${copy.email}</label>
        <input id="member-email" name="email" required type="email" />
        <button class="button" type="submit">${copy.addMember}</button>
      </form>
    </section>
    <section aria-labelledby="search-title" class="panel">
      <h2 id="search-title">${copy.savedSearch}</h2>
      <form action="/groups/${group.id}/search" class="form" method="post">
        <label for="search-states">${copy.states}</label>
        <input id="search-states" name="states" type="text" value="${search.states.join(", ")}" />
        <label for="search-cities">${copy.cities}</label>
        <input id="search-cities" name="cities" type="text" value="${search.cities.join(", ")}" />
        <fieldset class="choices">
          <legend>${copy.kinds}</legend>
          ${Object.values(PropertyKind).map(
            (kind) =>
              markup`<label><input${search.kinds.includes(kind) ? " checked" : ""} name="kinds" type="checkbox" value="${kind}"> ${propertyKindLabel(kind)}</label>`,
          )}
        </fieldset>
        <fieldset class="choices">
          <legend>${copy.saleTypes}</legend>
          ${Object.values(SaleType).map(
            (saleType) =>
              markup`<label><input${search.saleTypes.includes(saleType) ? " checked" : ""} name="saleTypes" type="checkbox" value="${saleType}"> ${saleTypeLabel(saleType)}</label>`,
          )}
        </fieldset>
        <label for="search-maximum-price">${copy.maximumPrice}</label>
        <input
          id="search-maximum-price"
          inputmode="decimal"
          name="maximumPrice"
          type="text"
          value="${centsToInput(search.maximumPriceInCents)}"
        />
        <label for="search-minimum-discount">${copy.minimumDiscount}</label>
        <input
          id="search-minimum-discount"
          inputmode="decimal"
          name="minimumDiscount"
          type="text"
          value="${basisPointsToInput(search.minimumDiscountInBasisPoints)}"
        />
        <button class="button" type="submit">${copy.save}</button>
      </form>
    </section>`;
}

export function importBody(group: PurchaseGroup, summary: ImportSummary | null): SafeHtml {
  return markup`<h1>${copy.import}</h1>
    <p class="muted">${copy.importHelp}</p>
    ${
      summary == null
        ? ""
        : markup`<section aria-labelledby="result-title" class="panel">
          <h2 id="result-title">${copy.importResult}</h2>
          <dl class="figures">
            ${Object.entries(summary).map(
              ([name, count]) =>
                markup`<div class="figure-item">
                  <dt>${name}</dt>
                  <dd>${count}</dd>
                </div>`,
            )}
          </dl>
        </section>`
    }
    <form
      action="/groups/${group.id}/import"
      class="panel form"
      enctype="multipart/form-data"
      method="post"
    >
      <label for="import-file">${copy.importFile}</label>
      <input accept=".csv,text/csv" id="import-file" name="file" required type="file" />
      <button class="button" type="submit">${copy.import}</button>
    </form>`;
}
