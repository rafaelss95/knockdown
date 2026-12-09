import type { SafeHtml } from "#source/adapters/http/html.ts";
import type {
  Activity,
  DealMember,
  SaleTermsVersion,
  StoredCostLine,
  StoredDebt,
} from "#source/application/ports.ts";
import type { LotView } from "#source/application/scenario-editing.ts";
import type { DecisionView } from "#source/application/votes.ts";
import type { BidTerms } from "#source/domain/bid.ts";
import type { ChecklistAnswer } from "#source/domain/diligence.ts";
import type { FieldView } from "#source/domain/lot-evidence.ts";
import type { LotFieldValue } from "#source/domain/lot.ts";
import type { SaleTerms } from "#source/domain/sale-terms.ts";
import type { Task } from "#source/domain/tasks.ts";
import {
  acceptanceLabel,
  activityLabel,
  bidStatusLabel,
  bindingLabel,
  boardColumnLabel,
  checklistLabel,
  checklistStatusLabel,
  copy,
  costGroupLabel,
  costKindLabel,
  debtKindLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtStatusLabel,
  decisionRuleLabel,
  decisionSubjectLabel,
  entryCountText,
  evidenceLabel,
  groupProblemLabel,
  lotFieldLabel,
  missingInputLabel,
  occupancyLabel,
  outcomeLabel,
  paymentMethodLabel,
  professionLabel,
  propertyKindLabel,
  purchaseStructureLabel,
  reviewSubjectLabel,
  roleLabel,
  saleInMonthsText,
  saleTermsPartLabel,
  saleTypeLabel,
  shareModeLabel,
  stageLabel,
  taskEffectLabel,
  taskEvidenceText,
  taskReasonText,
  taskText,
  timingLabel,
} from "#source/adapters/http/copy.ts";
import {
  basisPointsToField,
  centsToField,
  centsToInput,
  formatArea,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  formatPercent,
} from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";
import { activityDetail } from "#source/adapters/http/views/activity.ts";
import { lotFactsText, lotPricesText } from "#source/adapters/http/views/lot-summary.ts";
import { dealRuler } from "#source/adapters/http/views/ruler.ts";
import { BidStatus, nextStatuses, PaymentMethod } from "#source/domain/bid.ts";
import { boardColumns } from "#source/domain/board.ts";
import { calendarDateOf } from "#source/domain/calendar.ts";
import { CostGroup, CostLineKind, CostTiming, isRateKind } from "#source/domain/cost-line.ts";
import {
  DebtKind,
  DebtPayer,
  DebtPeriod,
  debtPeriod,
  DebtStatus,
  debtTotalInCents,
} from "#source/domain/debt.ts";
import { DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { checklist, ChecklistStatus, SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import {
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
  typedShareGap,
} from "#source/domain/group.ts";
import { LotField } from "#source/domain/lot.ts";
import {
  DealAssumption,
  Profession,
  professionFor,
  reviewSubjects,
} from "#source/domain/review.ts";
import {
  Acceptance,
  emptySaleTerms,
  Occupancy,
  saleTermsChanges,
} from "#source/domain/sale-terms.ts";
import { taskEffects } from "#source/domain/tasks.ts";

const STAGE_ROW_COUNT = 3;
const DEFAULT_STAGE_COUNT = 2;
const periodOrder = [
  DebtPeriod.BEFORE_ACQUISITION,
  DebtPeriod.ACQUISITION_YEAR,
  DebtPeriod.AFTER_ACQUISITION,
  DebtPeriod.WITHOUT_YEAR,
] as const;

export function lotBody(view: LotView): SafeHtml {
  const { lot } = view.opportunity;
  const base = `/opportunities/${view.opportunity.id}`;
  return markup`<header class="lot-header">
      <p class="label">${boardColumnLabel(view.opportunity.boardColumn)}</p>
      ${
        view.opportunity.isHeld
          ? markup`<form action="${base}/move/resume" class="inline-form" method="post">
              <span class="muted">${copy.heldNote}</span>
              <button class="button button-quiet" type="submit">${copy.resumeMoves}</button>
            </form>`
          : ""
      }
      <h1>${propertyKindLabel(lot.kind)} · ${lot.address}</h1>
      <p class="muted">${lotFactsText(lot)}</p>
      <p>${lotPricesText(lot)}</p>
      ${
        view.upcomingStage == null
          ? ""
          : markup`<p>
              ${copy.nextStage}: ${formatCalendarDate(view.upcomingStage.startsOn)} ·
              ${formatMoney(view.upcomingStage.minimumPriceInCents)}
            </p>`
      }
      <p>
        ${lot.link.length > 0 ? markup`<a href="${lot.link}" rel="noreferrer" target="_blank">${copy.source}</a> ·` : ""}
        <a href="${base}/dossier">${copy.dossier}</a> ·
        <a href="${base}/costs.csv">${copy.downloadCosts}</a>
      </p>
    </header>
    <div class="split">
      <div class="stack">
        ${dealRuler(view.analysis, view.opportunity.id)} ${resultsPanel(view)}
        ${costSheet(view, base)} ${scenarioForm(view, base)} ${factsPanel(view, base)}
        ${saleTermsPanel(view, base)} ${checklistPanel(view, base)} ${debtsPanel(view, base)}
        ${reviewsPanel(view, base)}
      </div>
      <div class="stack">
        ${tasksPanel(view)} ${dealPanel(view, base)} ${dealTermsPanel(view, base)} ${decisionPanel(view, base)}
        ${bidsPanel(view, base)} ${documentsPanel(view, base)} ${movePanel(view, base)}
        ${historyPanel(view)} ${activityPanel(view)}
      </div>
    </div>`;
}

function resultsPanel(view: LotView): SafeHtml {
  const { analysis } = view;
  const result = analysis.evaluation.result;
  if (result == null) {
    return markup`<section class="panel">
      <h2>${copy.scenario}</h2>
      <p>
        ${copy.missingInput}:
        ${analysis.evaluation.missingInputs.map((missing) => missingInputLabel(missing)).join(", ")}
      </p>
    </section>`;
  }
  return markup`<section aria-labelledby="results-title" class="panel">
    <h2 id="results-title">${copy.scenario}</h2>
    <table class="sheet">
      <thead>
        <tr>
          <th scope="col">${copy.metric}</th>
          <th scope="col">${copy.formula}</th>
          <th class="number" scope="col">${copy.result}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">${copy.totalCost}</th>
          <td data-label="${copy.formula}">
            ${formatMoney(result.bidInCents)} +
            ${formatMoney(result.totalCostInCents - result.bidInCents)}
          </td>
          <td class="number" data-label="${copy.result}">${formatMoney(result.totalCostInCents)}</td>
        </tr>
        <tr>
          <th scope="row">${copy.profit}</th>
          <td data-label="${copy.formula}">
            ${formatMoney(result.salePriceInCents)} - ${formatMoney(result.totalCostInCents)}
          </td>
          <td class="number" data-label="${copy.result}">${formatMoney(result.profitInCents)}</td>
        </tr>
        <tr>
          <th scope="row">${copy.returnOnTotalCost}</th>
          <td data-label="${copy.formula}">
            ${formatMoney(result.profitInCents)} / ${formatMoney(result.totalCostInCents)}
          </td>
          <td class="number" data-label="${copy.result}">
            ${formatPercent(result.returnOnTotalCostInBasisPoints)}
          </td>
        </tr>
        <tr>
          <th scope="row">${copy.returnOnBid}</th>
          <td data-label="${copy.formula}">
            ${formatMoney(result.profitInCents)} / ${formatMoney(result.bidInCents)}
          </td>
          <td class="number" data-label="${copy.result}">
            ${formatPercent(result.returnOnBidInBasisPoints)}
          </td>
        </tr>
      </tbody>
    </table>
    <h3>${copy.breakEvenTitle}</h3>
    <dl class="figures">
      <div class="figure-item">
        <dt>${copy.saleDrop}</dt>
        <dd>${formatPercent(analysis.breakEven?.saleDropInBasisPoints ?? null)}</dd>
      </div>
      <div class="figure-item">
        <dt>${copy.costRise}</dt>
        <dd>${formatPercent(analysis.breakEven?.costRiseInBasisPoints ?? null)}</dd>
      </div>
      <div class="figure-item">
        <dt>${copy.bidLimit}</dt>
        <dd>${formatMoney(analysis.breakEven?.bidLimitInCents ?? null)}</dd>
      </div>
      <div class="figure-item">
        <dt>${copy.returnCeiling}</dt>
        <dd>${formatMoney(analysis.returnCeilingInCents)}</dd>
      </div>
    </dl>
    <p class="muted">${copy.breakEvenNote}</p>
    <h3>${copy.sensitivity}</h3>
    <table class="sheet">
      <thead>
        <tr>
          <th scope="col">${copy.salePrice}</th>
          <th class="number" scope="col">${copy.profit}</th>
          <th class="number" scope="col">${copy.returnOnTotalCost}</th>
        </tr>
      </thead>
      <tbody>
        ${analysis.salePriceRows.map(
          (row) =>
            markup`<tr>
              <th scope="row">
                ${formatPercent(row.shareOfSalePriceInBasisPoints)} ·
                ${formatMoney(row.salePriceInCents)}
              </th>
              <td class="number" data-label="${copy.profit}">${formatMoney(row.profitInCents)}</td>
              <td class="number" data-label="${copy.returnOnTotalCost}">
                ${formatPercent(row.returnOnTotalCostInBasisPoints)}
              </td>
            </tr>`,
        )}${analysis.monthsRows.map(
          (row) =>
            markup`<tr>
              <th scope="row">
                ${saleInMonthsText(formatMoney(row.salePriceInCents), row.monthsToSale)}
              </th>
              <td class="number" data-label="${copy.profit}">${formatMoney(row.profitInCents)}</td>
              <td class="number" data-label="${copy.returnOnTotalCost}">
                ${formatPercent(row.returnOnTotalCostInBasisPoints)}
              </td>
            </tr>`,
        )}
      </tbody>
    </table>
  </section>`;
}

function costSheet(view: LotView, base: string): SafeHtml {
  const amounts = view.analysis.evaluation.result?.lineAmountsInCents ?? [];
  const itemizedInCents = view.analysis.evaluation.result?.itemizedInCents ?? null;
  return markup`<section aria-labelledby="costs-title" class="panel">
    <h2 id="costs-title">${copy.costSheet}</h2>
    <ul class="stack">
      ${view.analysis.scenario.costLines.map((line, index) =>
        costLineForm(line, amounts[index] ?? null, base, itemizedInCents),
      )}
      ${debtCostLine(view)}
    </ul>
    <details>
      <summary>${copy.addCostLine}</summary>
      ${costLineFields(null, base)}
    </details>
  </section>`;
}

function costLineForm(
  line: StoredCostLine,
  amountInCents: number | null,
  base: string,
  itemizedInCents: number | null,
): SafeHtml {
  return markup`<li class="cost-line" data-evidence="${line.evidence.evidenceClass}">
    <p>
      <strong>${line.label}</strong>
      ${line.isItemized ? markup`<span class="badge">${copy.partOfAggregate}</span>` : ""}
      <span class="muted"
        >${costGroupLabel(line.group)} · ${costKindLabel(line.kind)} · ${timingLabel(line.timing)} ·
        ${evidenceLabel(line.evidence.evidenceClass)}</span
      >
      <span class="number"
        >${amountInCents == null ? copy.calculationPending : formatMoney(amountInCents)}</span
      >
    </p>
    ${
      line.kind === CostLineKind.AGGREGATE
        ? markup`<p class="muted">
            ${copy.aggregateTotal} ${formatMoney(line.amountInCents)} · ${copy.aggregateItemized}
            ${formatMoney(itemizedInCents)} · ${copy.aggregateLeft} ${formatMoney(amountInCents)}
          </p>`
        : ""
    }
    <details>
      <summary>${copy.editCostLine}</summary>
      ${costLineFields(line, base)}
      <form action="${base}/cost-lines/${line.id}/remove" method="post">
        <button class="button button-quiet" type="submit">${copy.remove}</button>
      </form>
    </details>
  </li>`;
}

function debtCostLine(view: LotView): SafeHtml {
  const line = view.analysis.debtLine;
  if (line == null) {
    return markup``;
  }
  return markup`<li class="cost-line" data-evidence="${line.evidence.evidenceClass}">
    <p>
      <strong>${copy.buyerDebts}</strong>
      <span class="muted"
        >${costGroupLabel(line.group)} · ${evidenceLabel(line.evidence.evidenceClass)}</span
      >
      <span class="number">${formatMoney(line.amountInCents)}</span>
    </p>
  </li>`;
}

function costLineFields(line: StoredCostLine | null, base: string): SafeHtml {
  const prefix = line == null ? "new" : line.id;
  const action = line == null ? `${base}/cost-lines` : `${base}/cost-lines/${line.id}`;
  const parameter = line == null ? "" : parameterInput(line);
  return markup`<form action="${action}" class="form form-inline" method="post">
    <label for="${prefix}-label">${copy.label}</label
    ><input id="${prefix}-label" name="label" required type="text" value="${line?.label ?? ""}" />
    <label for="${prefix}-group">${copy.costGroup}</label
    ><select id="${prefix}-group" name="group">
      ${Object.values(CostGroup).map(
        (group) =>
          markup`<option${line?.group === group ? " selected" : ""} value="${group}">${costGroupLabel(group)}</option>`,
      )}
    </select>
    <label for="${prefix}-kind">${copy.formula}</label
    ><select id="${prefix}-kind" name="kind">
      ${Object.values(CostLineKind).map(
        (kind) =>
          markup`<option${line?.kind === kind ? " selected" : ""} value="${kind}">${costKindLabel(kind)}</option>`,
      )}
    </select>
    <label for="${prefix}-parameter">${copy.amount} / ${copy.rate}</label
    ><input
      id="${prefix}-parameter"
      inputmode="decimal"
      name="parameter"
      type="text"
      value="${parameter}"
    />
    <label for="${prefix}-timing">${copy.timing}</label
    ><select id="${prefix}-timing" name="timing">
      ${Object.values(CostTiming).map(
        (timing) =>
          markup`<option${line?.timing === timing ? " selected" : ""} value="${timing}">${timingLabel(timing)}</option>`,
      )}
    </select>
    ${evidenceFields(
      prefix,
      line?.evidence.evidenceClass ?? EvidenceClass.HYPOTHESIS,
      line?.evidence.source ?? "",
    )}
    <label class="check"
      ><input${line?.isItemized === true ? " checked" : ""} name="itemized" type="checkbox" value="yes" />
      ${copy.partOfAggregate}</label
    >
    <button class="button" type="submit">${copy.save}</button>
  </form>`;
}

function parameterInput(line: StoredCostLine): string {
  return isRateKind(line.kind)
    ? basisPointsToField(line.rateInBasisPoints)
    : centsToField(line.amountInCents);
}

function evidenceFields(prefix: string, evidenceClass: EvidenceClass, source: string): SafeHtml {
  return markup`<label for="${prefix}-evidence">${copy.evidence}</label
    ><select id="${prefix}-evidence" name="evidence">
      ${Object.values(EvidenceClass).map(
        (item) =>
          markup`<option${evidenceClass === item ? " selected" : ""} value="${item}">${evidenceLabel(item)}</option>`,
      )}
    </select>
    <label for="${prefix}-source">${copy.source}</label
    ><input id="${prefix}-source" name="source" type="text" value="${source}" />`;
}

function scenarioForm(view: LotView, base: string): SafeHtml {
  const { scenario } = view.analysis;
  return markup`<section aria-labelledby="scenario-title" class="panel">
    <h2 id="scenario-title">${copy.scenario}</h2>
    <form action="${base}/scenario" class="form" method="post">
      <label for="sale-price">${copy.salePrice}</label
      ><input
        id="sale-price"
        inputmode="decimal"
        name="salePrice"
        type="text"
        value="${centsToField(scenario.salePriceInCents)}"
      />
      ${evidenceFields(
        "sale-price",
        scenario.salePriceEvidence.evidenceClass,
        scenario.salePriceEvidence.source,
      )}
      <label for="months">${copy.monthsToSale}</label
      ><input
        id="months"
        inputmode="numeric"
        name="monthsToSale"
        type="text"
        value="${scenario.monthsToSale ?? ""}"
      />
      <label for="planned-bid">${copy.plannedBid}</label
      ><input
        id="planned-bid"
        inputmode="decimal"
        name="plannedBid"
        type="text"
        value="${centsToField(scenario.plannedBidInCents)}"
      />
      <label for="target-profit">${copy.targetProfit}</label
      ><input
        id="target-profit"
        inputmode="decimal"
        name="targetProfit"
        type="text"
        value="${centsToField(scenario.targetProfitInCents)}"
      />
      <button class="button" type="submit">${copy.save}</button>
    </form>
  </section>`;
}

function tasksPanel(view: LotView): SafeHtml {
  const { tasks } = view.analysis;
  const names = new Map(view.people.map((person) => [person.id, person.displayName]));
  return markup`<section aria-labelledby="tasks-title" class="panel">
    <h2 id="tasks-title">${copy.tasks}</h2>
    <ul class="stack">
      ${tasks.map(
        (task) =>
          markup`<li>
            <p data-critical="${task.isCritical}">${taskText(task)}</p>
            <p class="muted">
              ${copy.taskReason}: ${taskReasonText(task.kind)} ${copy.taskNeeds}:
              ${taskEvidenceText(task.kind)} ${copy.suggestedPerson}:
              ${names.get(task.suggestedPersonId) ?? ""}.
              ${taskEffectsText(task)}
            </p>
          </li>`,
      )}
    </ul>
  </section>`;
}

function taskEffectsText(task: Task): string {
  const effects = taskEffects(task);
  if (effects.length === 0) {
    return "";
  }
  return `${copy.taskAffects}: ${effects.map((effect) => taskEffectLabel(effect)).join(", ")}.`;
}

function dealPanel(view: LotView, base: string): SafeHtml {
  const plan = view.analysis.groupPlan;
  return markup`<section aria-labelledby="deal-title" class="panel">
    <h2 id="deal-title">${copy.members}</h2>
    <form action="${base}/deal/join" method="post">
      <button class="button button-quiet" type="submit">${copy.join}</button>
    </form>
    <form action="${base}/deal/share-mode" class="form form-inline" method="post">
      <label for="share-mode">${copy.shareMode}</label
      ><select id="share-mode" name="shareMode">
        ${Object.values(ShareMode).map(
          (mode) =>
            markup`<option${view.opportunity.shareMode === mode ? " selected" : ""} value="${mode}">${shareModeLabel(mode)}</option>`,
        )}
      </select>
      <button class="button" type="submit">${copy.save}</button>
    </form>
    <ul class="stack">
      ${view.analysis.members.map(
        (member, index) =>
          markup`<li class="member">
            <p>
              <span class="person-mark">${index + 1}</span> ${member.displayName} ·
              ${roleLabel(member.role)}${
                plan?.limitingMemberIndexes.includes(index) === true
                  ? markup` <span class="badge">${copy.limitingMember}</span>`
                  : ""
              }
            </p>
            ${
              plan?.members[index] == null
                ? ""
                : markup`<p class="muted">
                  ${copy.bidAmount} ${formatMoney(plan.members[index].bidShareInCents)} ·
                  ${copy.cashBeforeSale} ${formatMoney(plan.members[index].cashBeforeSaleInCents)} ·
                  ${copy.profitShare} ${formatMoney(plan.members[index].profitShareInCents)} ·
                  ${copy.shortfall} ${formatMoney(plan.members[index].shortfallInCents)}
                </p>`
            }
            <form
              action="${base}/deal/members/${member.personId}"
              class="form form-inline"
              method="post"
            >
              <label for="contribution-${member.personId}">${copy.maximumContribution}</label
              ><input
                id="contribution-${member.personId}"
                inputmode="decimal"
                name="maximumContribution"
                type="text"
                value="${centsToField(member.maximumContributionInCents)}"
              />
              <label for="typed-share-${member.personId}">${copy.typedShare}</label
              ><input
                id="typed-share-${member.personId}"
                inputmode="decimal"
                name="typedShare"
                type="text"
                value="${basisPointsToField(member.typedShareInBasisPoints)}"
              />
              <label for="role-${member.personId}">${copy.role}</label
              ><select id="role-${member.personId}" name="role">
                ${Object.values(MemberRole).map(
                  (role) =>
                    markup`<option${member.role === role ? " selected" : ""} value="${role}">${roleLabel(role)}</option>`,
                )}
              </select>
              <button class="button" type="submit">${copy.save}</button>
            </form>
          </li>`,
      )}
    </ul>
    ${view.analysis.groupProblems.map(
      (problem) =>
        markup`<p class="warning">${groupProblemText(problem, view.analysis.members)}</p>`,
    )}
    ${
      plan == null
        ? ""
        : markup`<dl class="figures">
            <div class="figure-item">
              <dt>${copy.pocketCeiling}</dt>
              <dd>${formatMoney(plan.pocketCeilingInCents)}</dd>
            </div>
            <div class="figure-item">
              <dt>${copy.pocketBidLimit}</dt>
              <dd>${formatMoney(plan.pocketBidLimitInCents)}</dd>
            </div>
            <div class="figure-item">
              <dt>${copy.ceiling}</dt>
              <dd>${formatMoney(plan.groupBidCeilingInCents)}</dd>
            </div>
          </dl>
          <p class="muted">${bindingLabel(plan.bindingLimit)}</p>`
    }
    <a href="${base}/group-simulation">${copy.simulateGroup}</a>
  </section>`;
}

function dealTermsPanel(view: LotView, base: string): SafeHtml {
  const current = view.opportunity.purchaseStructure;
  const isReviewed = view.analysis.reviews.some((entry) =>
    entry.review.subjects.includes(DealAssumption.PURCHASE_STRUCTURE),
  );
  return markup`<section aria-labelledby="terms-title" class="panel">
    <h2 id="terms-title">${copy.dealTerms}</h2>
    <form action="${base}/deal/terms" class="form" method="post">
      <label for="purchase-structure">${copy.purchaseStructure}</label>
      <select id="purchase-structure" name="purchaseStructure">
        <option value="">-</option>
        ${Object.values(PurchaseStructure).map(
          (structure) =>
            markup`<option${current === structure ? " selected" : ""} value="${structure}">${purchaseStructureLabel(structure)}</option>`,
        )}
      </select>
      <p class="muted">${isReviewed ? copy.reviewedByLawyer : copy.purchaseStructurePending}</p>
      <label for="exit-rule">${copy.exitRule}</label>
      <textarea id="exit-rule" name="exitRule">${view.opportunity.exitRule}</textarea>
      <button class="button" type="submit">${copy.save}</button>
    </form>
  </section>`;
}

function decisionPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="decision-title" class="panel">
    <h2 id="decision-title">${copy.vote}</h2>
    ${view.decisions.map(
      (decision) =>
        markup`<div>
          <p>
            ${decisionSubjectLabel(decision.subject)}: ${outcomeLabel(decision.outcome)} ·
            ${decisionRuleLabel(decision.rule)}
          </p>
          <p class="muted">${votersText(decision)}</p>
        </div>`,
    )}
    <form
      action="${base}/votes"
      aria-label="${decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}"
      class="vote-form"
      method="post"
    >
      <input name="subject" type="hidden" value="${DecisionSubject.ENTER_AUCTION}" />
      <button class="button" name="choice" type="submit" value="${VoteChoice.FOR}">
        ${copy.voteFor}
      </button>
      <button class="button button-quiet" name="choice" type="submit" value="${VoteChoice.AGAINST}">
        ${copy.voteAgainst}
      </button>
    </form>
  </section>`;
}

function votersText(decision: DecisionView): string {
  return [
    namedGroup(copy.voteFor, decision.forNames),
    namedGroup(copy.voteAgainst, decision.againstNames),
    namedGroup(copy.waitingFor, decision.waitingNames),
  ]
    .filter((part) => part.length > 0)
    .join(" · ");
}

function namedGroup(label: string, names: readonly string[]): string {
  return names.length === 0 ? "" : `${label}: ${names.join(", ")}`;
}

function bidsPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="bids-title" class="panel">
    <h2 id="bids-title">${copy.lotBids}</h2>
    <form action="${base}/bids" class="form form-inline" method="post">
      <label for="bid-amount">${copy.bidAmount}</label
      ><input
        id="bid-amount"
        inputmode="decimal"
        name="amount"
        required
        type="text"
        value="${centsToField(view.analysis.bidInCents)}"
      />
      <label for="bid-status">${copy.bidStatus}</label
      ><select id="bid-status" name="status">
        <option value="${BidStatus.PLANNED}">${bidStatusLabel(BidStatus.PLANNED)}</option>
        <option value="${BidStatus.PLACED}">${bidStatusLabel(BidStatus.PLACED)}</option>
      </select>
      <label for="bid-stage">${copy.auctionStage}</label
      ><select id="bid-stage" name="stage">
        <option value="">${copy.blankChoice}</option>
        ${stageNumbers(view).map(
          (stageNumber) =>
            markup`<option${stageNumber === upcomingStageNumber(view) ? " selected" : ""} value="${stageNumber}">${stageLabel(stageNumber)}</option>`,
        )}
      </select>
      <label for="bid-deposit">${copy.deposit}</label
      ><input id="bid-deposit" inputmode="decimal" name="deposit" type="text" />
      <label for="bid-payment-method">${copy.paymentMethod}</label
      ><select id="bid-payment-method" name="paymentMethod">
        <option value="">${copy.blankChoice}</option>
        ${Object.values(PaymentMethod).map(
          (method) => markup`<option value="${method}">${paymentMethodLabel(method)}</option>`,
        )}
      </select>
      <button class="button" type="submit">${copy.recordBid}</button>
    </form>
    <ul class="stack">
      ${view.bids.map(
        (bid) =>
          markup`<li>
            ${formatMoney(bid.amountInCents)} · ${bidStatusLabel(bid.status)} · ${copy.ceiling}
            ${formatMoney(bid.ceilingInCents)}${bidTermsText(bid).length === 0 ? "" : ` · ${bidTermsText(bid)}`}${
              bid.ceilingInCents != null && bid.amountInCents > bid.ceilingInCents
                ? markup` <span class="badge">${copy.bidAboveCeiling}</span>`
                : ""
            }
            ${nextStatuses(bid.status).map(
              (status) =>
                markup`<form action="${base}/bids/${bid.id}/status" class="inline-form" method="post">
                  <button class="button button-quiet" name="status" type="submit" value="${status}">
                    ${bidStatusLabel(status)}
                  </button>
                </form>`,
            )}
            <form action="${base}/bids/${bid.id}/undo" class="inline-form" method="post">
              <button class="button button-quiet" type="submit">${copy.remove}</button>
            </form>
          </li>`,
      )}
    </ul>
  </section>`;
}

function stageNumbers(view: LotView): number[] {
  const stageCount = Math.max(view.saleTerms.stages.length, DEFAULT_STAGE_COUNT);
  return Array.from({ length: stageCount }, (_, index) => index + 1);
}

function upcomingStageNumber(view: LotView): number | null {
  const upcoming = view.upcomingStage;
  if (upcoming == null) {
    return null;
  }
  return view.saleTerms.stages.indexOf(upcoming) + 1;
}

function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? "" : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? "" : `${copy.deposit} ${formatMoney(terms.depositInCents)}`,
    terms.paymentMethod == null ? "" : paymentMethodLabel(terms.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(" · ");
}

function factsPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="facts-title" class="panel">
    <h2 id="facts-title">${copy.lotFacts}</h2>
    <ul class="stack">
      ${view.fields.map((entry) => factItem(entry, base))}
    </ul>
  </section>`;
}

function groupProblemText(problem: GroupProblem, members: readonly DealMember[]): string {
  const label = groupProblemLabel(problem);
  if (problem !== GroupProblem.TYPED_SHARES_TOTAL) {
    return label;
  }
  const gapInBasisPoints = typedShareGap(members);
  const gapLabel = gapInBasisPoints > 0 ? copy.sharesMissing : copy.sharesOver;
  return `${label}. ${gapLabel} ${formatPercent(Math.abs(gapInBasisPoints))}`;
}

function factItem(entry: FieldView, base: string): SafeHtml {
  const evidence = entry.current?.evidence ?? { evidenceClass: EvidenceClass.MISSING, source: "" };
  const value = entry.current?.value ?? null;
  const prefix = `field-${entry.field}`;
  return markup`<li>
    <details>
      <summary>
        ${lotFieldLabel(entry.field)}: ${fieldValueText(entry.field, value)} ·
        ${evidenceLabel(evidence.evidenceClass)}${evidence.source.length > 0 ? ` · ${evidence.source}` : ""}
        ${entry.current == null ? "" : markup`<span class="muted">· ${entry.current.authorName}, ${formatCalendarDate(calendarDateOf(entry.current.createdAt))}</span>`}
      </summary>
      <form action="${base}/fields" class="form form-inline" method="post">
        <input name="field" type="hidden" value="${entry.field}" />
        <label for="${prefix}-value">${copy.value}</label>
        ${fieldInput(entry.field, value, `${prefix}-value`)}
        <label for="${prefix}-evidence">${copy.evidence}</label>
        <select id="${prefix}-evidence" name="evidence">
          ${Object.values(EvidenceClass).map(
            (evidenceClass) =>
              markup`<option${evidence.evidenceClass === evidenceClass ? " selected" : ""} value="${evidenceClass}">${evidenceLabel(evidenceClass)}</option>`,
          )}
        </select>
        <label for="${prefix}-source">${copy.source}</label>
        <input id="${prefix}-source" name="source" type="text" />
        <button class="button" type="submit">${copy.save}</button>
      </form>
      <h3>${copy.fieldHistory}</h3>
      <ol class="activity">
        ${entry.history.map(
          (version) =>
            markup`<li>
              ${formatDateTime(version.createdAt)} · ${fieldValueText(entry.field, version.value)} ·
              ${evidenceLabel(version.evidence.evidenceClass)} · ${version.evidence.source} ·
              ${version.authorName}
            </li>`,
        )}
      </ol>
    </details>
  </li>`;
}

function fieldInput(field: LotField, value: LotFieldValue, id: string): SafeHtml {
  if (field === LotField.SALE_TYPE) {
    return markup`<select id="${id}" name="value">
      <option value="">-</option>
      ${Object.values(SaleType).map(
        (saleType) =>
          markup`<option${value === saleType ? " selected" : ""} value="${saleType}">${saleTypeLabel(saleType)}</option>`,
      )}
    </select>`;
  }
  return markup`<input id="${id}" inputmode="decimal" name="value" type="text" value="${typeof value === "number" ? centsToField(value) : ""}" />`;
}

function fieldValueText(field: LotField, value: LotFieldValue): string {
  if (value == null) {
    return "-";
  }
  if (typeof value === "string") {
    return saleTypeLabel(value);
  }
  switch (field) {
    case LotField.APPRAISAL_VALUE:
    case LotField.PRICE: {
      return formatMoney(value);
    }
    case LotField.DISCOUNT: {
      return formatPercent(value);
    }
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA: {
      return formatArea(value);
    }
    case LotField.SALE_TYPE: {
      return String(value);
    }
  }
}

function saleTermsPanel(view: LotView, base: string): SafeHtml {
  const terms = view.saleTerms;
  const stages = Array.from({ length: STAGE_ROW_COUNT }, (_, index) => terms.stages[index] ?? null);
  return markup`<section aria-labelledby="sale-terms-title" class="panel">
    <h2 id="sale-terms-title">${copy.saleTerms}</h2>
    ${view.saleTermsHistory.length === 0 ? "" : saleTermsFigures(terms)}
    <details${view.saleTermsHistory.length === 0 ? " open" : ""}>
      <summary>${copy.changeSaleTerms}</summary>
      <form action="${base}/sale-terms" class="form" method="post">
        <label for="sale-auctioneer">${copy.auctioneer}</label>
        <input id="sale-auctioneer" name="auctioneer" type="text" value="${terms.auctioneer}" />
        ${stages.map(
          (stage, index) =>
            markup`<label for="stage-date-${index}">${copy.stageDate} ${index + 1}</label>
              <input id="stage-date-${index}" name="stageDate" type="date" value="${stage?.startsOn ?? ""}" />
              <label for="stage-price-${index}">${copy.stagePrice}</label>
              <input
                id="stage-price-${index}"
                inputmode="decimal"
                name="stagePrice"
                type="text"
                value="${centsToField(stage?.minimumPriceInCents ?? null)}"
              />`,
        )}
        <label for="sale-commission">${copy.commissionRule}</label>
        <input id="sale-commission" name="commissionRule" type="text" value="${terms.commissionRule}" />
        <label for="sale-payment">${copy.paymentRules}</label>
        <textarea id="sale-payment" name="paymentRules">${terms.paymentRules}</textarea>
        <label for="sale-financing">${copy.financingAcceptance}</label>
        <select id="sale-financing" name="financing">
          ${Object.values(Acceptance).map(
            (acceptance) =>
              markup`<option${terms.financingAcceptance === acceptance ? " selected" : ""} value="${acceptance}">${acceptanceLabel(acceptance)}</option>`,
          )}
        </select>
        <label for="sale-fgts">${copy.fgtsAcceptance}</label>
        <select id="sale-fgts" name="fgts">
          ${Object.values(Acceptance).map(
            (acceptance) =>
              markup`<option${terms.fgtsAcceptance === acceptance ? " selected" : ""} value="${acceptance}">${acceptanceLabel(acceptance)}</option>`,
          )}
        </select>
        <label for="sale-occupancy">${copy.occupancy}</label>
        <select id="sale-occupancy" name="occupancy">
          ${Object.values(Occupancy).map(
            (occupancy) =>
              markup`<option${terms.occupancy === occupancy ? " selected" : ""} value="${occupancy}">${occupancyLabel(occupancy)}</option>`,
          )}
        </select>
        <label for="sale-debts">${copy.declaredDebts}</label>
        <textarea id="sale-debts" name="declaredDebts">${terms.declaredDebts}</textarea>
        <label for="sale-source">${copy.source}</label>
        <input id="sale-source" name="source" type="text" value="${terms.source}" />
        <button class="button" type="submit">${copy.save}</button>
      </form>
    </details>
    ${view.saleTermsHistory.length === 0 ? "" : saleTermsHistoryList(view.saleTermsHistory)}
  </section>`;
}

function saleTermsHistoryList(history: readonly SaleTermsVersion[]): SafeHtml {
  const entries: SafeHtml[] = [];
  let previous = emptySaleTerms();
  for (const version of history) {
    const parts = saleTermsChanges(previous, version.terms).map((part) => saleTermsPartLabel(part));
    entries.push(markup`<li>
      <p>
        ${formatDateTime(version.createdAt)} · ${version.authorName} ·
        ${version.terms.source.length === 0 ? copy.sourcePending : version.terms.source}
      </p>
      <p class="muted">${stagesText(version.terms)}</p>
      <p class="muted">${parts.length === 0 ? copy.checkedAgain : `${copy.changedParts}: ${parts.join(", ")}`}</p>
    </li>`);
    previous = version.terms;
  }
  return markup`<details>
    <summary>${copy.saleTermsHistory}</summary>
    <ol class="stack">
      ${entries.toReversed()}
    </ol>
  </details>`;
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
      return `${stageLabel(index + 1)}: ${formatCalendarDate(stage.startsOn)}, ${price}`;
    })
    .join(" · ");
}

function saleTermsSummary(view: LotView): SafeHtml {
  return markup`<section class="panel">
    <h2>${copy.saleTerms}</h2>
    ${saleTermsFigures(view.saleTerms)}
  </section>`;
}

function saleTermsFigures(terms: SaleTerms): SafeHtml {
  return markup`<dl class="figures">
      <div class="figure-item"><dt>${copy.auctioneer}</dt><dd>${filledText(terms.auctioneer)}</dd></div>
      ${terms.stages.map(
        (stage, index) =>
          markup`<div class="figure-item">
            <dt>${copy.stageDate} ${index + 1}</dt>
            <dd>${formatCalendarDate(stage.startsOn)} · ${formatMoney(stage.minimumPriceInCents)}</dd>
          </div>`,
      )}
      <div class="figure-item"><dt>${copy.commissionRule}</dt><dd>${filledText(terms.commissionRule)}</dd></div>
      <div class="figure-item"><dt>${copy.paymentRules}</dt><dd>${filledText(terms.paymentRules)}</dd></div>
      <div class="figure-item">
        <dt>${copy.financingAcceptance}</dt><dd>${acceptanceLabel(terms.financingAcceptance)}</dd>
      </div>
      <div class="figure-item">
        <dt>${copy.fgtsAcceptance}</dt><dd>${acceptanceLabel(terms.fgtsAcceptance)}</dd>
      </div>
      <div class="figure-item"><dt>${copy.occupancy}</dt><dd>${occupancyLabel(terms.occupancy)}</dd></div>
      <div class="figure-item"><dt>${copy.declaredDebts}</dt><dd>${filledText(terms.declaredDebts)}</dd></div>
      <div class="figure-item"><dt>${copy.source}</dt><dd>${filledText(terms.source)}</dd></div>
    </dl>`;
}

function filledText(text: string): string {
  return text.trim().length === 0 ? copy.blankChoice : text;
}

function documentsPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="documents-title" class="panel">
    <h2 id="documents-title">${copy.documents}</h2>
    <form action="${base}/documents" class="form" method="post">
      <label for="source-link">${copy.sourceLink}</label
      ><input
        id="source-link"
        name="sourceLink"
        type="url"
        value="${view.opportunity.lot.link}"
      />
      <label for="notice-link">${copy.noticeLink}</label
      ><input
        id="notice-link"
        name="noticeLink"
        type="url"
        value="${view.opportunity.noticeLink}"
      />
      <label for="record-link">${copy.propertyRecordLink}</label
      ><input
        id="record-link"
        name="propertyRecordLink"
        type="url"
        value="${view.opportunity.propertyRecordLink}"
      />
      <button class="button" type="submit">${copy.save}</button>
    </form>
  </section>`;
}

function checklistPanel(view: LotView, base: string): SafeHtml {
  const { saleType } = view.opportunity.lot;
  if (saleType == null) {
    return markup``;
  }
  const answers = new Map(view.analysis.checklistAnswers.map((answer) => [answer.item, answer]));
  return markup`<section aria-labelledby="checklist-title" class="panel">
    <h2 id="checklist-title">${copy.checklist}</h2>
    <ul class="stack">
      ${checklist(saleType).map((entry) => {
        const answer = answers.get(entry.item) ?? null;
        return markup`<li data-critical="${entry.isCritical}">
          <details>
            <summary>
              ${checklistLabel(entry.item)}${entry.needsLawyer ? markup` <span class="badge">${copy.needsLawyer}</span>` : ""} ·
              ${answerText(answer)}
            </summary>
            <form action="${base}/checklist" class="form form-inline" method="post">
              <input name="item" type="hidden" value="${entry.item}" />
              <label for="status-${entry.item}">${copy.bidStatus}</label>
              <select id="status-${entry.item}" name="status">
                ${Object.values(ChecklistStatus).map(
                  (status) =>
                    markup`<option${(answer?.status ?? ChecklistStatus.OPEN) === status ? " selected" : ""} value="${status}">${checklistStatusLabel(status)}</option>`,
                )}
              </select>
              <label for="note-${entry.item}">${copy.note}</label>
              <input id="note-${entry.item}" name="note" type="text" value="${answer?.note ?? ""}" />
              <label for="source-${entry.item}">${copy.source}</label>
              <input id="source-${entry.item}" name="source" type="text" value="${answer?.source ?? ""}" />
              <button class="button" type="submit">${copy.save}</button>
            </form>
          </details>
        </li>`;
      })}
    </ul>
  </section>`;
}

function answerText(answer: ChecklistAnswer | null): string {
  const parts = [
    checklistStatusLabel(answer?.status ?? ChecklistStatus.OPEN),
    answer?.note ?? "",
    answer?.source ?? "",
  ];
  return parts.filter((part) => part.length > 0).join(" · ");
}

function debtsPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="debts-title" class="panel">
    <h2 id="debts-title">${copy.debtList}</h2>
    <p class="muted">${copy.propertyTaxSteps}</p>
    ${debtsSummary(view, base)}
    <details>
      <summary>${copy.addDebt}</summary>
      <form action="${base}/debts" class="form form-inline" method="post">
        <label for="debt-kind">${copy.debtKind}</label>
        <select id="debt-kind" name="kind">
          ${Object.values(DebtKind).map(
            (kind) =>
              markup`<option${kind === DebtKind.MUNICIPAL_PROPERTY_TAX ? " selected" : ""} value="${kind}">${debtKindLabel(kind)}</option>`,
          )}
        </select>
        <label for="debt-year">${copy.debtYear}</label>
        <input id="debt-year" inputmode="numeric" name="year" type="text" />
        <label for="debt-description">${copy.description}</label>
        <input id="debt-description" name="description" type="text" />
        <label for="debt-principal">${copy.principal}</label>
        <input id="debt-principal" inputmode="decimal" name="principal" required type="text" />
        <label for="debt-fine">${copy.fine}</label>
        <input id="debt-fine" inputmode="decimal" name="fine" type="text" />
        <label for="debt-interest">${copy.interest}</label>
        <input id="debt-interest" inputmode="decimal" name="interest" type="text" />
        <label for="debt-reference-date">${copy.referenceDate}</label>
        <input id="debt-reference-date" name="referenceDate" required type="date" />
        <label for="debt-status">${copy.debtStatus}</label>
        <select id="debt-status" name="status">
          ${Object.values(DebtStatus).map(
            (status) =>
              markup`<option${status === DebtStatus.OPEN ? " selected" : ""} value="${status}">${debtStatusLabel(status)}</option>`,
          )}
        </select>
        <label for="debt-payer">${copy.debtPayer}</label>
        <select id="debt-payer" name="payer">
          ${Object.values(DebtPayer).map(
            (payer) => markup`<option value="${payer}">${debtPayerLabel(payer)}</option>`,
          )}
        </select>
        <label for="debt-source">${copy.source}</label>
        <input id="debt-source" name="source" required type="text" />
        <button class="button" type="submit">${copy.recordDebt}</button>
      </form>
    </details>
  </section>`;
}

function debtsSummary(view: LotView, base: string | null): SafeHtml {
  const { debtLine, debts } = view.analysis;
  if (debts.length === 0) {
    return markup`<p class="muted">${copy.emptyDebts}</p>`;
  }
  return markup`${debtGroups(debts, view.acquisitionYear).map(
    (group) =>
      markup`${group.period == null ? "" : markup`<h3>${debtPeriodLabel(group.period)}</h3>`}
          <ul class="stack">
            ${group.debts.map((entry) => debtItem(entry, base))}
          </ul>`,
  )}
    <p>${copy.buyerDebts}: ${formatMoney(debtLine?.amountInCents ?? 0)}</p>`;
}

function debtGroups(debts: readonly StoredDebt[], acquisitionYear: number | null): DebtGroup[] {
  if (acquisitionYear == null) {
    return [{ debts, period: null }];
  }
  const groups: DebtGroup[] = [];
  for (const period of periodOrder) {
    const members = debts.filter((entry) => debtPeriod(entry.debt, acquisitionYear) === period);
    if (members.length === 0) {
      continue;
    }
    groups.push({ debts: members, period });
  }
  return groups;
}

function debtItem({ debt, id }: StoredDebt, base: string | null): SafeHtml {
  return markup`<li>
            <p>
              <strong>${debtKindLabel(debt.kind)} ${debt.year == null ? "" : String(debt.year)}</strong>
              ${debt.description}
              <span class="number">${formatMoney(debtTotalInCents(debt))}</span>
            </p>
            <p class="muted">
              ${copy.principal} ${formatMoney(debt.principalInCents)} · ${copy.fine}
              ${formatMoney(debt.fineInCents)} · ${copy.interest} ${formatMoney(debt.interestInCents)} ·
              ${debtStatusLabel(debt.status)} · ${copy.debtPayer}: ${debtPayerLabel(debt.payer)} ·
              ${copy.referenceDate} ${formatCalendarDate(debt.referenceDate)} · ${copy.source}: ${debt.source}
            </p>
            ${
              base == null
                ? ""
                : markup`<form action="${base}/debts/${id}/remove" method="post">
                    <button class="button button-quiet" type="submit">${copy.remove}</button>
                  </form>`
            }
          </li>`;
}

function reviewsPanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="reviews-title" class="panel">
    <h2 id="reviews-title">${copy.professionalReviews}</h2>
    ${reviewsSummary(view)}
    <details>
      <summary>${copy.addReview}</summary>
      <form action="${base}/reviews" class="form" method="post">
        <label for="review-profession">${copy.profession}</label>
        <select id="review-profession" name="profession">
          ${Object.values(Profession).map(
            (profession) =>
              markup`<option${profession === Profession.LAWYER ? " selected" : ""} value="${profession}">${professionLabel(profession)}</option>`,
          )}
        </select>
        <label for="review-name">${copy.professionalName}</label>
        <input id="review-name" name="professionalName" required type="text" />
        <label for="review-registration">${copy.registrationNumber}</label>
        <input id="review-registration" name="registrationNumber" required type="text" />
        <label for="review-date">${copy.reviewedOn}</label>
        <input id="review-date" name="reviewedOn" required type="date" />
        <label for="review-scope">${copy.scope}</label>
        <textarea id="review-scope" name="scope" required></textarea>
        <fieldset class="choices">
          <legend>${copy.coveredAssumptions}</legend>
          ${reviewSubjects(view.opportunity.lot.saleType).map(
            (subject) =>
              markup`<label><input name="subjects" type="checkbox" value="${subject}"> ${reviewSubjectLabel(subject)} (${professionLabel(professionFor(subject))})</label>`,
          )}
        </fieldset>
        <button class="button" type="submit">${copy.recordReview}</button>
      </form>
    </details>
  </section>`;
}

function reviewsSummary(view: LotView): SafeHtml {
  const { neededReviews, reviews, uncoveredReviews } = view.analysis;
  return markup`<h3>${copy.neededReviews}</h3>
    <ul class="stack">
      ${neededReviews.map(
        (subject) =>
          markup`<li>${reviewSubjectLabel(subject)} (${professionLabel(professionFor(subject))}) · ${uncoveredReviews.includes(subject) ? copy.waitingForReview : copy.reviewed}</li>`,
      )}
    </ul>
    ${reviews.length === 0 ? markup`<p class="muted">${copy.emptyReviews}</p>` : ""}
    <ol class="activity">
      ${reviews.map(
        (entry) =>
          markup`<li>
            ${formatCalendarDate(entry.review.reviewedOn)} · ${professionLabel(entry.review.profession)} ·
            ${entry.review.professionalName} (${entry.review.registrationNumber}) ·
            ${entry.review.scope} · ${entry.review.subjects.map((subject) => reviewSubjectLabel(subject)).join(", ")}
            · ${copy.author} ${entry.authorName}
          </li>`,
      )}
    </ol>`;
}

function movePanel(view: LotView, base: string): SafeHtml {
  return markup`<section aria-labelledby="move-title" class="panel">
    <h2 id="move-title">${copy.move}</h2>
    <form action="${base}/move" class="form" method="post">
      <label for="move-to">${copy.board}</label
      ><select id="move-to" name="to">
        ${boardColumns().map(
          (column) =>
            markup`<option${view.opportunity.boardColumn === column ? " selected" : ""} value="${column}">${boardColumnLabel(column)}</option>`,
        )}
      </select>
      <label for="move-reason">${copy.reason}</label
      ><input id="move-reason" name="reason" type="text" />
      <button class="button" type="submit">${copy.move}</button>
    </form>
  </section>`;
}

function historyPanel(view: LotView): SafeHtml {
  return markup`<section aria-labelledby="history-title" class="panel">
    <h2 id="history-title">${copy.history}</h2>
    <ol class="activity">
      ${view.versions.map(
        (version) =>
          markup`<li>
            ${formatDateTime(version.createdAt)} · ${version.origin} ·
            ${formatMoney(version.lot.priceInCents)}${
              version.changedFields.length > 0
                ? ` · ${version.changedFields.map((field) => lotFieldLabel(field)).join(", ")}`
                : ""
            }
          </li>`,
      )}
    </ol>
  </section>`;
}

function activityPanel(view: LotView): SafeHtml {
  if (view.activities.length === 0) {
    return markup``;
  }
  const names = new Map(view.people.map((person) => [person.id, person.displayName]));
  return markup`<section aria-labelledby="lot-activity-title" class="panel">
    <h2 id="lot-activity-title">${copy.lotActivity}</h2>
    <details>
      <summary>${entryCountText(view.activities.length)}</summary>
      <ol class="activity">
        ${view.activities.map(
          (activity) =>
            markup`<li>
              <p>${activityText(activity)}</p>
              <p class="muted">${activityAuthor(activity, names)} · ${formatDateTime(activity.createdAt)}</p>
            </li>`,
        )}
      </ol>
    </details>
  </section>`;
}

function activityText(activity: Activity): string {
  const detail = activityDetail(activity);
  const label = activityLabel(activity.kind);
  return detail.length === 0 ? label : `${label}: ${detail}`;
}

function activityAuthor(activity: Activity, names: ReadonlyMap<string, string>): string {
  if (activity.createdBy == null) {
    return copy.automaticAuthor;
  }
  return names.get(activity.createdBy) ?? "";
}

export function dossierBody(view: LotView, generatedAt: string, authorName: string): SafeHtml {
  const { lot } = view.opportunity;
  return markup`<article class="dossier">
<h1>${copy.dossier} · ${propertyKindLabel(lot.kind)} · ${lot.address}</h1>
<p class="muted">${copy.generatedBy} ${authorName} · ${formatDateTime(generatedAt)} · ${lot.district}, ${lot.city ?? copy.locationPending} - ${lot.state}</p>
<p class="muted">${copy.breakEvenNote}</p>
${resultsPanel(view)}
<section class="panel"><h2>${copy.costSheet}</h2><table class="sheet"><thead><tr><th scope="col">${copy.metric}</th><th scope="col">${copy.formula}</th><th scope="col">${copy.evidence}</th><th class="number" scope="col">${copy.result}</th></tr></thead><tbody>${view.analysis.scenario.costLines.map((line, index) => markup`<tr><th scope="row">${line.label}</th><td data-label="${copy.formula}">${costKindLabel(line.kind)}</td><td data-label="${copy.evidence}">${evidenceLabel(line.evidence.evidenceClass)}</td><td class="number" data-label="${copy.result}">${formatMoney(view.analysis.evaluation.result?.lineAmountsInCents[index] ?? null)}</td></tr>`)}${view.analysis.debtLine == null ? "" : markup`<tr><th scope="row">${copy.buyerDebts}</th><td data-label="${copy.formula}">${costKindLabel(view.analysis.debtLine.kind)}</td><td data-label="${copy.evidence}">${evidenceLabel(view.analysis.debtLine.evidence.evidenceClass)}</td><td class="number" data-label="${copy.result}">${formatMoney(view.analysis.debtLine.amountInCents)}</td></tr>`}</tbody></table></section>
${saleTermsSummary(view)}
<section class="panel"><h2>${copy.lotFacts}</h2><table class="sheet"><thead><tr><th scope="col">${copy.label}</th><th scope="col">${copy.value}</th><th scope="col">${copy.evidence}</th><th scope="col">${copy.source}</th></tr></thead><tbody>${view.fields.map((entry) => markup`<tr><th scope="row">${lotFieldLabel(entry.field)}</th><td data-label="${copy.value}">${fieldValueText(entry.field, entry.current?.value ?? null)}</td><td data-label="${copy.evidence}">${evidenceLabel(entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING)}</td><td data-label="${copy.source}">${entry.current?.evidence.source ?? ""}</td></tr>`)}</tbody></table></section>
${tasksPanel(view)}
${checklistPanel(view, `/opportunities/${view.opportunity.id}`)}
<section class="panel"><h2>${copy.debtList}</h2>${debtsSummary(view, null)}</section>
<section class="panel"><h2>${copy.professionalReviews}</h2>${reviewsSummary(view)}</section>
${historyPanel(view)}
</article>`;
}

export function confirmBidBody(view: LotView, amountInCents: number, terms: BidTerms): SafeHtml {
  const base = `/opportunities/${view.opportunity.id}`;
  return markup`<section aria-labelledby="confirm-title" class="panel">
<h1 id="confirm-title">${copy.confirmBid}</h1>
<dl class="figures">
<div class="figure-item"><dt>${copy.bidAmount}</dt><dd>${formatMoney(amountInCents)}</dd></div>
<div class="figure-item"><dt>${copy.profit}</dt><dd>${formatMoney(view.analysis.evaluation.result?.profitInCents ?? null)}</dd></div>
<div class="figure-item"><dt>${copy.pocketBidLimit}</dt><dd>${formatMoney(view.analysis.groupPlan?.pocketBidLimitInCents ?? null)}</dd></div>
<div class="figure-item"><dt>${copy.ceiling}</dt><dd>${formatMoney(view.analysis.ceilingInCents)}</dd></div>
</dl>
${bidTermsText(terms).length === 0 ? "" : markup`<p class="muted">${bidTermsText(terms)}</p>`}
<form action="${base}/bids" method="post">
<input name="amount" type="hidden" value="${centsToInput(amountInCents)}">
<input name="status" type="hidden" value="${BidStatus.PLACED}">
<input name="stage" type="hidden" value="${terms.stageNumber ?? ""}">
<input name="deposit" type="hidden" value="${centsToInput(terms.depositInCents)}">
<input name="paymentMethod" type="hidden" value="${terms.paymentMethod ?? ""}">
<input name="confirmed" type="hidden" value="yes">
<button class="button" type="submit">${copy.confirmBid}</button>
<a class="button button-quiet" href="${base}">${copy.lotPage}</a>
</form>
</section>`;
}

type DebtGroup = {
  debts: readonly StoredDebt[];
  period: DebtPeriod | null;
};
