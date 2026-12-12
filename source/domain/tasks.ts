import type { InferOutput } from 'valibot';
import { array, boolean, enum_, object, pipe, readonly, string } from 'valibot';
import type { ChecklistItem } from '#source/domain/diligence';
import type { GroupProblem } from '#source/domain/group';
import type { LotField } from '#source/domain/lot';
import type { Profession } from '#source/domain/review';
import type { MissingInput } from '#source/domain/scenario';
import { ScenarioInput } from '#source/domain/scenario';

export enum TaskEffect {
  BID_CEILING = 'bid-ceiling',
  EVIDENCE = 'evidence',
  GROUP_SHARES = 'group-shares',
  PROFIT = 'profit',
  READY_TO_BID = 'ready-to-bid',
}

export enum TaskKind {
  ADD_NOTICE_LINK = 'add-notice-link',
  ADD_PROPERTY_RECORD_LINK = 'add-property-record-link',
  ADD_SOURCE_LINK = 'add-source-link',
  CHECK_PROPERTY_TAX = 'check-property-tax',
  CHOOSE_PURCHASE_STRUCTURE = 'choose-purchase-structure',
  FILL_COST_LINE = 'fill-cost-line',
  FILL_MONTHS_TO_SALE = 'fill-months-to-sale',
  FILL_SALE_PRICE = 'fill-sale-price',
  FIX_PURCHASE_GROUP = 'fix-purchase-group',
  RECHECK_SALE_TERMS = 'recheck-sale-terms',
  RECORD_AUCTION_DATES = 'record-auction-dates',
  REQUEST_REVIEW = 'request-review',
  RESOLVE_CONCERN = 'resolve-concern',
  RESOLVE_SOURCE_CONFLICT = 'resolve-source-conflict',
}

export function derivedTasks(facts: TaskFacts): Task[] {
  const tasks: Task[] = [];
  const dealOwnerId = facts.bidderId ?? facts.lotOwnerId;
  const add = (kind: TaskKind, isCritical: boolean, subject: string, personId: string): void => {
    tasks.push({ isCritical, kind, subject, suggestedPersonId: personId });
  };
  if (!facts.hasNoticeLink) {
    add(TaskKind.ADD_NOTICE_LINK, true, '', facts.lotOwnerId);
  }
  if (!facts.hasPropertyRecordLink) {
    add(TaskKind.ADD_PROPERTY_RECORD_LINK, true, '', facts.lotOwnerId);
  }
  for (const missing of facts.missingInputs) {
    add(taskKindFor(missing.input), true, missing.label, facts.lotOwnerId);
  }
  for (const concern of facts.concerns) {
    add(TaskKind.RESOLVE_CONCERN, true, concern, facts.lotOwnerId);
  }
  for (const field of facts.conflictingFields) {
    add(TaskKind.RESOLVE_SOURCE_CONFLICT, true, field, facts.lotOwnerId);
  }
  if (!facts.hasAuctionDates) {
    add(TaskKind.RECORD_AUCTION_DATES, true, '', facts.lotOwnerId);
  }
  if (facts.needsSaleTermsCheck) {
    add(TaskKind.RECHECK_SALE_TERMS, true, '', dealOwnerId);
  }
  if (!facts.hasSourceLink) {
    add(TaskKind.ADD_SOURCE_LINK, false, '', facts.lotOwnerId);
  }
  if (facts.needsPropertyTaxCheck) {
    add(TaskKind.CHECK_PROPERTY_TAX, false, '', facts.lotOwnerId);
  }
  if (facts.needsPurchaseStructure) {
    add(TaskKind.CHOOSE_PURCHASE_STRUCTURE, false, '', dealOwnerId);
  }
  for (const profession of facts.professionsToAsk) {
    add(TaskKind.REQUEST_REVIEW, false, profession, dealOwnerId);
  }
  for (const problem of facts.groupProblems) {
    add(TaskKind.FIX_PURCHASE_GROUP, false, problem, dealOwnerId);
  }
  return tasks;
}

export function taskEffects(task: Task): TaskEffect[] {
  const effects = task.isCritical ? [TaskEffect.READY_TO_BID] : [];
  switch (task.kind) {
    case TaskKind.ADD_NOTICE_LINK:
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
    case TaskKind.RECORD_AUCTION_DATES:
    case TaskKind.RESOLVE_CONCERN:
      return effects;
    case TaskKind.ADD_SOURCE_LINK:
    case TaskKind.RECHECK_SALE_TERMS:
    case TaskKind.REQUEST_REVIEW:
    case TaskKind.RESOLVE_SOURCE_CONFLICT:
      return [effects, [TaskEffect.EVIDENCE]].flat();
    case TaskKind.CHECK_PROPERTY_TAX:
    case TaskKind.FILL_COST_LINE:
    case TaskKind.FILL_MONTHS_TO_SALE:
    case TaskKind.FILL_SALE_PRICE:
      return [effects, [TaskEffect.BID_CEILING, TaskEffect.PROFIT]].flat();
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
    case TaskKind.FIX_PURCHASE_GROUP:
      return [effects, [TaskEffect.BID_CEILING, TaskEffect.GROUP_SHARES]].flat();
  }
}

export function criticalTaskCount(tasks: readonly Task[]): number {
  return tasks.filter((task) => task.isCritical).length;
}

function taskKindFor(input: ScenarioInput): TaskKind {
  switch (input) {
    case ScenarioInput.COST_LINE:
      return TaskKind.FILL_COST_LINE;
    case ScenarioInput.MONTHS_TO_SALE:
      return TaskKind.FILL_MONTHS_TO_SALE;
    case ScenarioInput.SALE_PRICE:
      return TaskKind.FILL_SALE_PRICE;
  }
}

export const analyzedTaskSchema = object({
  effects: pipe(array(enum_(TaskEffect)), readonly()),
  isCritical: boolean(),
  kind: enum_(TaskKind),
  subject: string(),
  suggestedPersonId: string(),
});

export type Task = {
  isCritical: boolean;
  kind: TaskKind;
  subject: string;
  suggestedPersonId: string;
};

export type TaskFacts = {
  bidderId: string | null;
  concerns: readonly ChecklistItem[];
  conflictingFields: readonly LotField[];
  groupProblems: readonly GroupProblem[];
  hasAuctionDates: boolean;
  hasNoticeLink: boolean;
  hasPropertyRecordLink: boolean;
  hasSourceLink: boolean;
  lotOwnerId: string;
  missingInputs: readonly MissingInput[];
  needsPropertyTaxCheck: boolean;
  needsPurchaseStructure: boolean;
  needsSaleTermsCheck: boolean;
  professionsToAsk: readonly Profession[];
};

export type AnalyzedTask = InferOutput<typeof analyzedTaskSchema>;
