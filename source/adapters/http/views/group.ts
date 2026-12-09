import type { RejectedRow } from "#source/adapters/caixa/caixa-list.ts";
import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { ImportSummary } from "#source/application/list-import.ts";
import type { GroupDetails } from "#source/application/people.ts";
import type { PurchaseGroup } from "#source/application/ports.ts";
import type { PilotMetrics } from "#source/domain/pilot-metrics.ts";
import { caixaHeadings } from "#source/adapters/caixa/caixa-format.ts";
import { ListProblem } from "#source/adapters/caixa/caixa-list.ts";
import {
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  hoursText,
  propertyKindLabel,
  rowProblemLabel,
  saleTypeLabel,
} from "#source/adapters/http/copy.ts";
import {
  basisPointsToField,
  centsToField,
  formatCalendarDate,
  formatPercent,
} from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";
import { FinishField, HEAD_LINE_COUNT, PART_LINE_COUNT } from "#source/adapters/http/list-parts.ts";
import { DecisionRule } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";

export function groupsBody(groups: readonly PurchaseGroup[]): SafeHtml {
  return markup`<h1>${copy.groups}</h1>
    <div class="stack">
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
      </form>
    </div>`;
}

export function settingsBody(details: GroupDetails, metrics: PilotMetrics): SafeHtml {
  const { group, members, rules } = details;
  const search = group.savedSearch;
  return markup`<h1>${group.name}</h1>
    <div class="stack">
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
      <section aria-labelledby="rules-title" class="panel">
        <h2 id="rules-title">${copy.decisionRules}</h2>
        ${rules.map(
          (
            item,
          ) => markup`<form action="/groups/${group.id}/rules" class="form form-inline" method="post">
            <input name="subject" type="hidden" value="${item.subject}" />
            <label for="rule-${item.subject}">${decisionSubjectLabel(item.subject)}</label>
            <select id="rule-${item.subject}" name="rule">
              ${Object.values(DecisionRule).map(
                (rule) =>
                  markup`<option${item.rule === rule ? " selected" : ""} value="${rule}">${decisionRuleLabel(rule)}</option>`,
              )}
            </select>
            <button class="button" type="submit">${copy.save}</button>
          </form>`,
        )}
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
            value="${centsToField(search.maximumPriceInCents)}"
          />
          <label for="search-minimum-discount">${copy.minimumDiscount}</label>
          <input
            id="search-minimum-discount"
            inputmode="decimal"
            name="minimumDiscount"
            type="text"
            value="${basisPointsToField(search.minimumDiscountInBasisPoints)}"
          />
          <button class="button" type="submit">${copy.save}</button>
        </form>
      </section>
      ${pilotPanel(metrics)}
    </div>`;
}

function pilotPanel(metrics: PilotMetrics): SafeHtml {
  const figures = [
    { label: copy.quickTriage, value: formatPercent(metrics.quickTriageShareInBasisPoints) },
    { label: copy.medianDecision, value: hoursText(metrics.medianDecisionHours) },
    { label: copy.confirmedInputs, value: formatPercent(metrics.confirmedInputShareInBasisPoints) },
    { label: copy.bidsAboveCeiling, value: String(metrics.bidsAboveCeilingCount) },
  ];
  return markup`<section aria-labelledby="pilot-title" class="panel">
    <h2 id="pilot-title">${copy.pilotMetrics}</h2>
    <dl class="figures">
      ${figures.map(
        (figure) =>
          markup`<div class="figure-item">
            <dt>${figure.label}</dt>
            <dd>${figure.value.length === 0 ? copy.calculationPending : figure.value}</dd>
          </div>`,
      )}
    </dl>
    <p class="muted">
      ${copy.weeklyTriage}:
      ${metrics.weeklyTriageCounts
        .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
        .join(" · ")}
    </p>
  </section>`;
}

export function importBody(group: PurchaseGroup, report: ImportReport): SafeHtml {
  return markup`<h1>${copy.import}</h1>
    <p class="muted">${copy.importHelp}</p>
    <div class="stack">
      ${Object.values(ListProblem).map((problem) => listProblemPanel(problem, problem === report.problem))}
      ${report.summary == null ? "" : summaryPanel(report.summary, report.rejectedRows.length)}
      ${report.rejectedRows.length === 0 ? "" : rejectedRowsPanel(report.rejectedRows)}
      <section
        aria-labelledby="stopped-title"
        class="panel"
        data-part="import-stopped"
        hidden
        role="alert"
      >
        <h2 id="stopped-title">${copy.importStoppedTitle}</h2>
        <p>${copy.importStoppedHelp}</p>
      </section>
      <form
        action="/groups/${group.id}/import"
        class="panel form"
        data-head-line-count="${HEAD_LINE_COUNT}"
        data-part="list-import"
        data-part-line-count="${PART_LINE_COUNT}"
        data-parts-path="/groups/${group.id}/import/parts"
        enctype="multipart/form-data"
        method="post"
      >
        <label for="import-file">${copy.importFile}</label>
        <input accept=".csv,text/csv" id="import-file" name="file" required type="file" />
        <button class="button" type="submit">${copy.import}</button>
        <div class="stack" data-part="import-progress" hidden>
          <label for="import-progress">${copy.importProgress}</label>
          <progress class="progress" id="import-progress" max="1" value="0"></progress>
        </div>
      </form>
      <form
        action="/groups/${group.id}/import/finish"
        data-part="import-finish"
        hidden
        method="post"
      >
        ${Object.values(FinishField).map((name) => markup`<input name="${name}" type="hidden" />`)}
      </form>
    </div>`;
}

function listProblemPanel(problem: ListProblem, isShown: boolean): SafeHtml {
  switch (problem) {
    case ListProblem.MISSING_HEADER: {
      return markup`<section
        aria-labelledby="${problem}-title"
        class="panel"
        data-part="import-problem"
        data-problem="${problem}"
        ${isShown ? "" : "hidden"}
        role="alert"
      >
        <h2 id="${problem}-title">${copy.foreignListTitle}</h2>
        <p>${copy.foreignListHelp}</p>
        <p>${caixaHeadings.join(", ")}</p>
      </section>`;
    }
  }
}

function summaryPanel(summary: ImportSummary, rejectedCount: number): SafeHtml {
  const figures = [
    { count: summary.created, label: copy.lotsCreated },
    { count: summary.changed, label: copy.lotsChanged },
    { count: summary.unchanged, label: copy.lotsUnchanged },
    { count: summary.delisted, label: copy.lotsDelisted },
    { count: summary.skipped, label: copy.lotsSkipped },
    { count: rejectedCount, label: copy.rejectedRows },
  ];
  return markup`<section aria-labelledby="result-title" class="panel">
    <h2 id="result-title">${copy.importResult}</h2>
    <dl class="figures">
      ${figures.map(
        (figure) =>
          markup`<div class="figure-item">
            <dt>${figure.label}</dt>
            <dd>${figure.count}</dd>
          </div>`,
      )}
    </dl>
  </section>`;
}

function rejectedRowsPanel(rows: readonly RejectedRow[]): SafeHtml {
  return markup`<section aria-labelledby="rejected-title" class="panel">
    <h2 id="rejected-title">${copy.rejectedRows}</h2>
    <p class="muted">${copy.rejectedRowsHelp}</p>
    <ul class="stack">
      ${rows.map(
        (row) =>
          markup`<li>${copy.fileLine} ${row.lineNumber}: ${rowProblemLabel(row.problem)}</li>`,
      )}
    </ul>
  </section>`;
}

type ImportReport = {
  problem: ListProblem | null;
  rejectedRows: readonly RejectedRow[];
  summary: ImportSummary | null;
};
