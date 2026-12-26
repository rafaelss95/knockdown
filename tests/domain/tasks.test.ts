import { expect, test } from 'vitest';
import type { TaskFacts } from '#source/domain/tasks';
import { ChecklistItem } from '#source/domain/diligence';
import { GroupProblem } from '#source/domain/group';
import { LotField } from '#source/domain/lot';
import { Profession } from '#source/domain/review';
import { ScenarioInput } from '#source/domain/scenario';
import {
  criticalTaskCount,
  derivedTasks,
  TaskEffect,
  taskEffects,
  TaskKind,
} from '#source/domain/tasks';

const settled: TaskFacts = {
  bidderId: null,
  concerns: [],
  conflictingFields: [],
  groupProblems: [],
  hasAuctionDates: true,
  hasNoticeLink: true,
  hasPropertyRecordLink: true,
  hasSourceLink: true,
  lotOwnerId: 'owner',
  missingInputs: [],
  needsPropertyTaxCheck: false,
  needsPurchaseStructure: false,
  needsSaleTermsCheck: false,
  professionsToAsk: [],
};
const unsettled: TaskFacts = {
  ...settled,
  bidderId: 'bidder',
  concerns: [ChecklistItem.LIENS],
  conflictingFields: [LotField.PRICE],
  groupProblems: [GroupProblem.BIDDER_COUNT],
  hasNoticeLink: false,
  hasPropertyRecordLink: false,
  hasSourceLink: false,
  missingInputs: [
    { input: ScenarioInput.SALE_PRICE, label: '' },
    { input: ScenarioInput.MONTHS_TO_SALE, label: '' },
    { input: ScenarioInput.COST_LINE, label: 'Renovation' },
  ],
  needsPropertyTaxCheck: true,
  needsPurchaseStructure: true,
  professionsToAsk: [Profession.LAWYER],
};

test('turns every gap into a task and counts the critical ones', () => {
  const tasks = derivedTasks(unsettled);
  expect(
    tasks.map((task) => [task.kind, task.isCritical, task.subject, task.suggestedPersonId]),
  ).toStrictEqual([
    [TaskKind.ADD_NOTICE_LINK, true, '', 'owner'],
    [TaskKind.ADD_PROPERTY_RECORD_LINK, true, '', 'owner'],
    [TaskKind.FILL_SALE_PRICE, true, '', 'owner'],
    [TaskKind.FILL_MONTHS_TO_SALE, true, '', 'owner'],
    [TaskKind.FILL_COST_LINE, true, 'Renovation', 'owner'],
    [TaskKind.RESOLVE_CONCERN, true, ChecklistItem.LIENS, 'owner'],
    [TaskKind.RESOLVE_SOURCE_CONFLICT, true, LotField.PRICE, 'owner'],
    [TaskKind.ADD_SOURCE_LINK, false, '', 'owner'],
    [TaskKind.CHECK_PROPERTY_TAX, false, '', 'owner'],
    [TaskKind.CHOOSE_PURCHASE_STRUCTURE, false, '', 'bidder'],
    [TaskKind.REQUEST_REVIEW, false, Profession.LAWYER, 'bidder'],
    [TaskKind.FIX_PURCHASE_GROUP, false, GroupProblem.BIDDER_COUNT, 'bidder'],
  ]);
  expect({ critical: criticalTaskCount(tasks) }).toStrictEqual({ critical: 7 });
  expect(tasks.map((task) => taskEffects(task))).toStrictEqual([
    [TaskEffect.READY_TO_BID],
    [TaskEffect.READY_TO_BID],
    [TaskEffect.READY_TO_BID, TaskEffect.BID_CEILING, TaskEffect.PROFIT],
    [TaskEffect.READY_TO_BID, TaskEffect.BID_CEILING, TaskEffect.PROFIT],
    [TaskEffect.READY_TO_BID, TaskEffect.BID_CEILING, TaskEffect.PROFIT],
    [TaskEffect.READY_TO_BID],
    [TaskEffect.READY_TO_BID, TaskEffect.EVIDENCE],
    [TaskEffect.EVIDENCE],
    [TaskEffect.BID_CEILING, TaskEffect.PROFIT],
    [TaskEffect.BID_CEILING, TaskEffect.GROUP_SHARES],
    [TaskEffect.EVIDENCE],
    [TaskEffect.BID_CEILING, TaskEffect.GROUP_SHARES],
  ]);
});

test('opens no task when nothing is missing and asks the lot owner without a bidder', () => {
  expect(derivedTasks(settled)).toStrictEqual([]);
  expect(derivedTasks({ ...settled, needsPurchaseStructure: true })).toStrictEqual([
    {
      isCritical: false,
      kind: TaskKind.CHOOSE_PURCHASE_STRUCTURE,
      subject: '',
      suggestedPersonId: 'owner',
    },
  ]);
});
