import { expect, test } from "vitest";
import { ChecklistItem } from "#source/domain/diligence.ts";
import { GroupProblem } from "#source/domain/group.ts";
import { LotField } from "#source/domain/lot.ts";
import { Profession } from "#source/domain/review.ts";
import { ScenarioInput } from "#source/domain/scenario.ts";
import { criticalTaskCount, derivedTasks, TaskKind } from "#source/domain/tasks.ts";

test("turns every gap into a task and counts the critical ones", () => {
  const tasks = derivedTasks({
    concerns: [ChecklistItem.LIENS],
    conflictingFields: [LotField.PRICE],
    groupProblems: [GroupProblem.BIDDER_COUNT],
    hasNoticeLink: false,
    hasPropertyRecordLink: false,
    hasSourceLink: false,
    missingInputs: [
      { input: ScenarioInput.SALE_PRICE, label: "" },
      { input: ScenarioInput.MONTHS_TO_SALE, label: "" },
      { input: ScenarioInput.COST_LINE, label: "Renovation" },
    ],
    needsPropertyTaxCheck: true,
    needsPurchaseStructure: true,
    professionsToAsk: [Profession.LAWYER],
  });
  expect(tasks).toEqual([
    { isCritical: true, kind: TaskKind.ADD_NOTICE_LINK, subject: "" },
    { isCritical: true, kind: TaskKind.ADD_PROPERTY_RECORD_LINK, subject: "" },
    { isCritical: true, kind: TaskKind.FILL_SALE_PRICE, subject: "" },
    { isCritical: true, kind: TaskKind.FILL_MONTHS_TO_SALE, subject: "" },
    { isCritical: true, kind: TaskKind.FILL_COST_LINE, subject: "Renovation" },
    { isCritical: true, kind: TaskKind.RESOLVE_CONCERN, subject: ChecklistItem.LIENS },
    { isCritical: true, kind: TaskKind.RESOLVE_SOURCE_CONFLICT, subject: LotField.PRICE },
    { isCritical: false, kind: TaskKind.ADD_SOURCE_LINK, subject: "" },
    { isCritical: false, kind: TaskKind.CHECK_PROPERTY_TAX, subject: "" },
    { isCritical: false, kind: TaskKind.CHOOSE_PURCHASE_STRUCTURE, subject: "" },
    { isCritical: false, kind: TaskKind.REQUEST_REVIEW, subject: Profession.LAWYER },
    { isCritical: false, kind: TaskKind.FIX_PURCHASE_GROUP, subject: GroupProblem.BIDDER_COUNT },
  ]);
  expect({ critical: criticalTaskCount(tasks) }).toEqual({ critical: 7 });
});

test("opens no task when nothing is missing", () => {
  expect(
    derivedTasks({
      concerns: [],
      conflictingFields: [],
      groupProblems: [],
      hasNoticeLink: true,
      hasPropertyRecordLink: true,
      hasSourceLink: true,
      missingInputs: [],
      needsPropertyTaxCheck: false,
      needsPurchaseStructure: false,
      professionsToAsk: [],
    }),
  ).toEqual([]);
});
