import { expect, test } from 'vitest';
import {
  acceptanceLabel,
  activityLabel,
  bidProgressStatusLabel,
  bindingLabel,
  checklistAnswerStatusLabel,
  checklistLabel,
  costGroupLabel,
  costKindLabel,
  dealChangeLabel,
  debtKindLabel,
  debtPayerLabel,
  debtPaymentStatusLabel,
  debtPeriodLabel,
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
  pipelineColumnLabel,
  pipelineRuleLabel,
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
} from '#source/client/copy';
import { RowProblem } from '#source/contract/list-import';
import { ActivityKind, DealChange, LinkKind, SettingsPart } from '#source/contract/shared';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { DebtKind, DebtPayer, DebtPeriod, DebtPaymentStatus } from '#source/domain/debt';
import { DecisionOutcome, DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { LotField, PropertyKind } from '#source/domain/lot';
import { PipelineColumn, MoveReason } from '#source/domain/pipeline';
import { Profession } from '#source/domain/review';
import { Acceptance, Occupancy, SaleTermsPart } from '#source/domain/sale-terms';
import { TaskEffect, TaskKind } from '#source/domain/tasks';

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

test('names every value of every list with its own label in words', () => {
  const problems = [
    labelProblems('acceptance', Acceptance, acceptanceLabel),
    labelProblems('activity', ActivityKind, activityLabel),
    labelProblems('bid status', BidProgressStatus, bidProgressStatusLabel),
    labelProblems('binding limit', BindingLimit, bindingLabel),
    labelProblems('pipeline column', PipelineColumn, pipelineColumnLabel),
    labelProblems('pipeline rule', PipelineColumn, pipelineRuleLabel),
    labelProblems('checklist item', ChecklistItem, checklistLabel),
    labelProblems('checklist status', ChecklistAnswerStatus, checklistAnswerStatusLabel),
    labelProblems('cost group', CostGroup, costGroupLabel),
    labelProblems('cost kind', CostLineKind, costKindLabel),
    labelProblems('deal change', DealChange, dealChangeLabel),
    labelProblems('debt kind', DebtKind, debtKindLabel),
    labelProblems('debt payer', DebtPayer, debtPayerLabel),
    labelProblems('debt period', DebtPeriod, debtPeriodLabel),
    labelProblems('debt payment status', DebtPaymentStatus, debtPaymentStatusLabel),
    labelProblems('decision rule', DecisionRule, decisionRuleLabel),
    labelProblems('decision subject', DecisionSubject, decisionSubjectLabel),
    labelProblems('evidence', EvidenceClass, evidenceLabel),
    labelProblems('group problem', GroupProblem, groupProblemLabel),
    labelProblems('link kind', LinkKind, linkKindLabel),
    labelProblems('lot field', LotField, lotFieldLabel),
    labelProblems('move reason', MoveReason, moveReasonLabel),
    labelProblems('occupancy', Occupancy, occupancyLabel),
    labelProblems('outcome', DecisionOutcome, outcomeLabel),
    labelProblems('payment method', PaymentMethod, paymentMethodLabel),
    labelProblems('profession', Profession, professionLabel),
    labelProblems('property kind', PropertyKind, propertyKindLabel),
    labelProblems('purchase structure', PurchaseStructure, purchaseStructureLabel),
    labelProblems('role', MemberRole, roleLabel),
    labelProblems('row problem', RowProblem, rowProblemLabel),
    labelProblems('sale terms part', SaleTermsPart, saleTermsPartLabel),
    labelProblems('sale type', SaleType, saleTypeLabel),
    labelProblems('settings part', SettingsPart, settingsPartLabel),
    labelProblems('share mode', ShareMode, shareModeLabel),
    labelProblems('task effect', TaskEffect, taskEffectLabel),
    labelProblems('task', TaskKind, taskLabel),
    labelProblems('timing', CostTiming, timingLabel),
  ].flat();
  expect(problems).toEqual([]);
});
