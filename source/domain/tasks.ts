import type { InferOutput } from 'valibot';
import { boolean, enum_, object, string } from 'valibot';
import type { ChecklistItem } from '#source/domain/diligence';
import type { GroupProblem } from '#source/domain/group';
import type { LotField } from '#source/domain/lot';
import type { Profession } from '#source/domain/review';
import type { MissingInput } from '#source/domain/scenario';
import { listSchema } from '#source/domain/list-schema';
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

const evidenceEffects = [TaskEffect.EVIDENCE] as const;
const moneyEffects = [TaskEffect.BID_CEILING, TaskEffect.PROFIT] as const;
const shareEffects = [TaskEffect.BID_CEILING, TaskEffect.GROUP_SHARES] as const;
const effectsByKind: Readonly<Record<TaskKind, ReadonlyArray<TaskEffect>>> = {
  [TaskKind.ADD_NOTICE_LINK]: [],
  [TaskKind.ADD_PROPERTY_RECORD_LINK]: [],
  [TaskKind.ADD_SOURCE_LINK]: evidenceEffects,
  [TaskKind.CHECK_PROPERTY_TAX]: moneyEffects,
  [TaskKind.CHOOSE_PURCHASE_STRUCTURE]: shareEffects,
  [TaskKind.FILL_COST_LINE]: moneyEffects,
  [TaskKind.FILL_MONTHS_TO_SALE]: moneyEffects,
  [TaskKind.FILL_SALE_PRICE]: moneyEffects,
  [TaskKind.FIX_PURCHASE_GROUP]: shareEffects,
  [TaskKind.RECHECK_SALE_TERMS]: evidenceEffects,
  [TaskKind.RECORD_AUCTION_DATES]: [],
  [TaskKind.REQUEST_REVIEW]: evidenceEffects,
  [TaskKind.RESOLVE_CONCERN]: [],
  [TaskKind.RESOLVE_SOURCE_CONFLICT]: evidenceEffects,
};

export function derivedTasks(facts: TaskFacts): ReadonlyArray<Task> {
  return [criticalTasks(facts), lighterTasks(facts)].flat();
}

function criticalTasks(facts: TaskFacts): ReadonlyArray<Task> {
  const tasks: Task[] = [];
  const add = (kind: TaskKind, subject = '', personId = facts.lotOwnerId): void => {
    tasks.push({ isCritical: true, kind, subject, suggestedPersonId: personId });
  };
  if (!facts.hasNoticeLink) {
    add(TaskKind.ADD_NOTICE_LINK);
  }
  if (!facts.hasPropertyRecordLink) {
    add(TaskKind.ADD_PROPERTY_RECORD_LINK);
  }
  for (const missing of facts.missingInputs) {
    add(taskKindFor(missing.input), missing.label);
  }
  for (const concern of facts.concerns) {
    add(TaskKind.RESOLVE_CONCERN, concern);
  }
  for (const field of facts.conflictingFields) {
    add(TaskKind.RESOLVE_SOURCE_CONFLICT, field);
  }
  if (!facts.hasAuctionDates) {
    add(TaskKind.RECORD_AUCTION_DATES);
  }
  if (facts.needsSaleTermsCheck) {
    add(TaskKind.RECHECK_SALE_TERMS, '', facts.bidderId ?? facts.lotOwnerId);
  }
  return tasks;
}

function lighterTasks(facts: TaskFacts): ReadonlyArray<Task> {
  const tasks: Task[] = [];
  const dealOwnerId = facts.bidderId ?? facts.lotOwnerId;
  const add = (kind: TaskKind, subject = '', personId = dealOwnerId): void => {
    tasks.push({ isCritical: false, kind, subject, suggestedPersonId: personId });
  };
  if (!facts.hasSourceLink) {
    add(TaskKind.ADD_SOURCE_LINK, '', facts.lotOwnerId);
  }
  if (facts.needsPropertyTaxCheck) {
    add(TaskKind.CHECK_PROPERTY_TAX, '', facts.lotOwnerId);
  }
  if (facts.needsPurchaseStructure) {
    add(TaskKind.CHOOSE_PURCHASE_STRUCTURE);
  }
  for (const profession of facts.professionsToAsk) {
    add(TaskKind.REQUEST_REVIEW, profession);
  }
  for (const problem of facts.groupProblems) {
    add(TaskKind.FIX_PURCHASE_GROUP, problem);
  }
  return tasks;
}

export function taskEffects(task: Task): TaskEffect[] {
  const readinessEffects = task.isCritical ? [TaskEffect.READY_TO_BID] : [];
  return [readinessEffects, effectsByKind[task.kind]].flat();
}

export function criticalTaskCount(tasks: ReadonlyArray<Task>): number {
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
  effects: listSchema(enum_(TaskEffect)),
  isCritical: boolean(),
  kind: enum_(TaskKind),
  subject: string(),
  suggestedPersonId: string(),
});

export type AnalyzedTask = InferOutput<typeof analyzedTaskSchema>;

export type OpportunityFacts = {
  bidderId: string | null;
  hasAuctionDates: boolean;
  hasNoticeLink: boolean;
  hasPropertyRecordLink: boolean;
  hasSourceLink: boolean;
  lotOwnerId: string;
  needsPurchaseStructure: boolean;
  needsSaleTermsCheck: boolean;
};

export type Task = Omit<AnalyzedTask, 'effects'>;

export type TaskFacts = OpportunityFacts & WorkFacts;

type WorkFacts = {
  concerns: ReadonlyArray<ChecklistItem>;
  conflictingFields: ReadonlyArray<LotField>;
  groupProblems: ReadonlyArray<GroupProblem>;
  missingInputs: ReadonlyArray<MissingInput>;
  needsPropertyTaxCheck: boolean;
  professionsToAsk: ReadonlyArray<Profession>;
};
