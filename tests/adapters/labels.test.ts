import { expect, test } from "vitest";
import { RowProblem } from "#source/adapters/caixa/caixa-list.ts";
import {
  acceptanceLabel,
  activityLabel,
  bidStatusLabel,
  bindingLabel,
  boardColumnLabel,
  boardRuleLabel,
  checklistLabel,
  checklistStatusLabel,
  costGroupLabel,
  costKindLabel,
  dealChangeLabel,
  debtKindLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtStatusLabel,
  decisionRuleLabel,
  decisionSubjectLabel,
  evidenceLabel,
  groupProblemLabel,
  linkKindLabel,
  lotFieldLabel,
  moveReasonLabel,
  occupancyLabel,
  outcomeLabel,
  paymentMethodLabel,
  professionLabel,
  propertyKindLabel,
  purchaseStructureLabel,
  roleLabel,
  rowProblemLabel,
  saleTermsPartLabel,
  saleTypeLabel,
  settingsPartLabel,
  shareModeLabel,
  taskEffectLabel,
  taskLabel,
  timingLabel,
} from "#source/adapters/http/copy.ts";
import { DealChange } from "#source/application/deal.ts";
import { LinkKind } from "#source/application/opportunities.ts";
import { SettingsPart } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn, MoveReason } from "#source/domain/board.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { DebtKind, DebtPayer, DebtPeriod, DebtStatus } from "#source/domain/debt.ts";
import { DecisionOutcome, DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { ChecklistItem, ChecklistStatus, SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from "#source/domain/group.ts";
import { LotField, PropertyKind } from "#source/domain/lot.ts";
import { Profession } from "#source/domain/review.ts";
import { Acceptance, Occupancy, SaleTermsPart } from "#source/domain/sale-terms.ts";
import { TaskEffect, TaskKind } from "#source/domain/tasks.ts";

function labelProblems<T extends string>(
  name: string,
  members: Readonly<Record<string, T>>,
  label: (member: T) => string,
): string[] {
  const problems: string[] = [];
  const seen = new Map<string, T>();
  for (const member of Object.values(members)) {
    const text = label(member);
    if (text.trim().length === 0 || text === member) {
      problems.push(`${name} ${member} has no label of its own`);
      continue;
    }
    const earlier = seen.get(text);
    if (earlier != null) {
      problems.push(`${name} ${earlier} and ${member} share the label ${text}`);
      continue;
    }
    seen.set(text, member);
  }
  return problems;
}

test("names every value of every list with its own label in words", () => {
  const problems = [
    labelProblems("acceptance", Acceptance, acceptanceLabel),
    labelProblems("activity", ActivityKind, activityLabel),
    labelProblems("bid status", BidStatus, bidStatusLabel),
    labelProblems("binding limit", BindingLimit, bindingLabel),
    labelProblems("board column", BoardColumn, boardColumnLabel),
    labelProblems("board rule", BoardColumn, boardRuleLabel),
    labelProblems("checklist item", ChecklistItem, checklistLabel),
    labelProblems("checklist status", ChecklistStatus, checklistStatusLabel),
    labelProblems("cost group", CostGroup, costGroupLabel),
    labelProblems("cost kind", CostLineKind, costKindLabel),
    labelProblems("deal change", DealChange, dealChangeLabel),
    labelProblems("debt kind", DebtKind, debtKindLabel),
    labelProblems("debt payer", DebtPayer, debtPayerLabel),
    labelProblems("debt period", DebtPeriod, debtPeriodLabel),
    labelProblems("debt status", DebtStatus, debtStatusLabel),
    labelProblems("decision rule", DecisionRule, decisionRuleLabel),
    labelProblems("decision subject", DecisionSubject, decisionSubjectLabel),
    labelProblems("evidence", EvidenceClass, evidenceLabel),
    labelProblems("group problem", GroupProblem, groupProblemLabel),
    labelProblems("link", LinkKind, linkKindLabel),
    labelProblems("lot field", LotField, lotFieldLabel),
    labelProblems("move reason", MoveReason, moveReasonLabel),
    labelProblems("occupancy", Occupancy, occupancyLabel),
    labelProblems("outcome", DecisionOutcome, outcomeLabel),
    labelProblems("payment method", PaymentMethod, paymentMethodLabel),
    labelProblems("profession", Profession, professionLabel),
    labelProblems("property kind", PropertyKind, propertyKindLabel),
    labelProblems("purchase structure", PurchaseStructure, purchaseStructureLabel),
    labelProblems("role", MemberRole, roleLabel),
    labelProblems("row problem", RowProblem, rowProblemLabel),
    labelProblems("sale terms part", SaleTermsPart, saleTermsPartLabel),
    labelProblems("sale type", SaleType, saleTypeLabel),
    labelProblems("settings part", SettingsPart, settingsPartLabel),
    labelProblems("share mode", ShareMode, shareModeLabel),
    labelProblems("task effect", TaskEffect, taskEffectLabel),
    labelProblems("task", TaskKind, taskLabel),
    labelProblems("timing", CostTiming, timingLabel),
  ].flat();
  expect(problems).toEqual([]);
});
