import type { LotJudgment } from '#source/application/lot-judgment';
import type { LotRecords } from '#source/application/lot-records';
import type { Opportunity } from '#source/application/stored-records';
import type { Task } from '#source/domain/tasks';
import { usesDefaultTarget } from '#source/application/assumptions';
import { AnalysisDepth, judgeRecords } from '#source/application/lot-judgment';
import { domainMembers, openWork } from '#source/application/open-work';
import { hasReturnCeiling } from '#source/domain/ceiling';
import { groupPlan } from '#source/domain/group';
import { fieldViews } from '#source/domain/lot-evidence';

export function settlingAnalysis(opportunity: Opportunity, records: LotRecords): SettlingAnalysis {
  const judged = judgeRecords(opportunity, records, null, AnalysisDepth.SUMMARY);
  const fields =
    records.fieldRecords.length === 0 ? [] : fieldViews(records.versions, records.fieldRecords);
  return {
    hasCeiling: hasCeiling(opportunity, records, judged),
    judgment: judged.judgment,
    stageJudgments: judged.stageJudgments,
    stageWait: judged.stageWait,
    tasks: openWork(opportunity, records, judged, fields).tasks,
    usesDefaultTarget: usesDefaultTarget(records.assumptions),
  };
}

function hasCeiling(
  opportunity: Opportunity,
  { members }: LotRecords,
  { bidInCents, scenario }: LotJudgment,
): boolean {
  if (members.length === 0) {
    return hasReturnCeiling(scenario);
  }
  const plan = groupPlan(scenario, bidInCents, domainMembers(members), opportunity.shareMode);
  return plan?.groupBidCeilingInCents != null;
}

export type SettlingAnalysis = {
  hasCeiling: boolean;
  judgment: LotJudgment['judgment'];
  stageJudgments: LotJudgment['stageJudgments'];
  stageWait: LotJudgment['stageWait'];
  tasks: ReadonlyArray<Task>;
  usesDefaultTarget: boolean;
};
