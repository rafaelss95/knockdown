import type { ChecklistItem } from "#source/domain/diligence.ts";
import type { GroupProblem } from "#source/domain/group.ts";
import type { LotField } from "#source/domain/lot.ts";
import type { Profession } from "#source/domain/review.ts";
import type { MissingInput } from "#source/domain/scenario.ts";
import { ScenarioInput } from "#source/domain/scenario.ts";

export enum TaskKind {
  ADD_NOTICE_LINK = "add-notice-link",
  ADD_PROPERTY_RECORD_LINK = "add-property-record-link",
  ADD_SOURCE_LINK = "add-source-link",
  CHECK_PROPERTY_TAX = "check-property-tax",
  CHOOSE_PURCHASE_STRUCTURE = "choose-purchase-structure",
  FILL_COST_LINE = "fill-cost-line",
  FILL_MONTHS_TO_SALE = "fill-months-to-sale",
  FILL_SALE_PRICE = "fill-sale-price",
  FIX_PURCHASE_GROUP = "fix-purchase-group",
  REQUEST_REVIEW = "request-review",
  RESOLVE_CONCERN = "resolve-concern",
  RESOLVE_SOURCE_CONFLICT = "resolve-source-conflict",
}

export function derivedTasks(facts: TaskFacts): Task[] {
  const tasks: Task[] = [];
  if (!facts.hasNoticeLink) {
    tasks.push({ isCritical: true, kind: TaskKind.ADD_NOTICE_LINK, subject: "" });
  }
  if (!facts.hasPropertyRecordLink) {
    tasks.push({ isCritical: true, kind: TaskKind.ADD_PROPERTY_RECORD_LINK, subject: "" });
  }
  for (const missing of facts.missingInputs) {
    tasks.push({ isCritical: true, kind: taskKindFor(missing.input), subject: missing.label });
  }
  for (const concern of facts.concerns) {
    tasks.push({ isCritical: true, kind: TaskKind.RESOLVE_CONCERN, subject: concern });
  }
  for (const field of facts.conflictingFields) {
    tasks.push({ isCritical: true, kind: TaskKind.RESOLVE_SOURCE_CONFLICT, subject: field });
  }
  if (!facts.hasSourceLink) {
    tasks.push({ isCritical: false, kind: TaskKind.ADD_SOURCE_LINK, subject: "" });
  }
  if (facts.needsPropertyTaxCheck) {
    tasks.push({ isCritical: false, kind: TaskKind.CHECK_PROPERTY_TAX, subject: "" });
  }
  if (facts.needsPurchaseStructure) {
    tasks.push({ isCritical: false, kind: TaskKind.CHOOSE_PURCHASE_STRUCTURE, subject: "" });
  }
  for (const profession of facts.professionsToAsk) {
    tasks.push({ isCritical: false, kind: TaskKind.REQUEST_REVIEW, subject: profession });
  }
  for (const problem of facts.groupProblems) {
    tasks.push({ isCritical: false, kind: TaskKind.FIX_PURCHASE_GROUP, subject: problem });
  }
  return tasks;
}

export function criticalTaskCount(tasks: readonly Task[]): number {
  return tasks.filter((task) => task.isCritical).length;
}

function taskKindFor(input: ScenarioInput): TaskKind {
  switch (input) {
    case ScenarioInput.COST_LINE: {
      return TaskKind.FILL_COST_LINE;
    }
    case ScenarioInput.MONTHS_TO_SALE: {
      return TaskKind.FILL_MONTHS_TO_SALE;
    }
    case ScenarioInput.SALE_PRICE: {
      return TaskKind.FILL_SALE_PRICE;
    }
  }
}

export type Task = {
  isCritical: boolean;
  kind: TaskKind;
  subject: string;
};

export type TaskFacts = {
  concerns: readonly ChecklistItem[];
  conflictingFields: readonly LotField[];
  groupProblems: readonly GroupProblem[];
  hasNoticeLink: boolean;
  hasPropertyRecordLink: boolean;
  hasSourceLink: boolean;
  missingInputs: readonly MissingInput[];
  needsPropertyTaxCheck: boolean;
  needsPurchaseStructure: boolean;
  professionsToAsk: readonly Profession[];
};
