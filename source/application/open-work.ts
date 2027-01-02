import type { InferOutput } from 'valibot';
import type { LotJudgment } from '#source/application/lot-judgment';
import type { LotRecords } from '#source/application/lot-records';
import type { DealMember, Opportunity, StoredDebt } from '#source/application/stored-records';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { GroupProblem, Member } from '#source/domain/group';
import type { FieldView } from '#source/domain/lot-evidence';
import type { ReviewSubject } from '#source/domain/review';
import type { analyzedTaskSchema, OpportunityFacts } from '#source/domain/tasks';
import { calendarDateOf } from '#source/domain/calendar';
import { CostLineKind } from '#source/domain/cost-line';
import { hasPropertyTaxDebt } from '#source/domain/debt';
import {
  applicableAnswers,
  ChecklistAnswerStatus,
  ChecklistItem,
  concernsOf,
} from '#source/domain/diligence';
import { groupProblems, MemberRole } from '#source/domain/group';
import { conflictingFields } from '#source/domain/lot-evidence';
import { neededReviews, professionsToAsk, uncoveredSubjects } from '#source/domain/review';
import { needsFreshCheck } from '#source/domain/sale-terms';
import { missingInputs } from '#source/domain/scenario';
import { derivedTasks, taskEffects } from '#source/domain/tasks';

export function openWork(
  opportunity: Opportunity,
  records: LotRecords,
  judged: LotJudgment,
  fields: ReadonlyArray<FieldView>,
): OpenWork {
  const { debts, members, reviews } = records;
  const answers = applicableAnswers(records.answers, opportunity.lot.saleType);
  const problems =
    members.length > 0 ? groupProblems(domainMembers(members), opportunity.shareMode) : [];
  const needed = neededReviews({
    hasDebts: debts.length > 0,
    hasGroupStructure: members.length > 1 && opportunity.purchaseStructure != null,
    hasIncomeTaxRate: judged.stored.costLines.some(
      (line) => line.kind === CostLineKind.INCOME_TAX && line.rateInBasisPoints != null,
    ),
    saleType: opportunity.lot.saleType,
  });
  const uncovered = uncoveredSubjects(
    needed,
    reviews.map((entry) => entry.review),
  );
  const tasks = derivedTasks({
    ...opportunityFacts(opportunity, records),
    concerns: concernsOf(answers),
    conflictingFields: conflictingFields(fields),
    groupProblems: problems,
    missingInputs: missingInputs(judged.scenario),
    needsPropertyTaxCheck: !isPropertyTaxChecked(debts, answers),
    professionsToAsk: professionsToAsk(uncovered),
  });
  return {
    answers,
    groupProblems: problems,
    neededReviews: needed,
    tasks: tasks.map((task) => ({
      effects: taskEffects(task),
      isCritical: task.isCritical,
      kind: task.kind,
      subject: task.subject,
      suggestedPersonId: task.suggestedPersonId,
    })),
    uncoveredReviews: uncovered,
  };
}

function opportunityFacts(
  opportunity: Opportunity,
  { members, now, saleTerms }: LotRecords,
): OpportunityFacts {
  const bidder = members.find((member) => member.role === MemberRole.BIDDER);
  return {
    bidderId: bidder?.personId ?? null,
    hasAuctionDates: (saleTerms?.terms.stages ?? []).length > 0,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    hasSourceLink: opportunity.lot.link.length > 0,
    lotOwnerId: opportunity.createdBy,
    needsPurchaseStructure: members.length > 1 && opportunity.purchaseStructure == null,
    needsSaleTermsCheck:
      saleTerms != null &&
      needsFreshCheck(saleTerms.terms, calendarDateOf(saleTerms.checkedAt), calendarDateOf(now)),
  };
}

export function domainMembers(members: ReadonlyArray<DealMember>): ReadonlyArray<Member> {
  return members.map((member) => ({
    maximumContributionInCents: member.maximumContributionInCents,
    role: member.role,
    typedShareInBasisPoints: member.typedShareInBasisPoints,
  }));
}

function isPropertyTaxChecked(
  debts: ReadonlyArray<StoredDebt>,
  answers: ReadonlyArray<ChecklistAnswer>,
): boolean {
  return (
    hasPropertyTaxDebt(debts.map((entry) => entry.debt)) ||
    answers.some(
      (answer) =>
        answer.item === ChecklistItem.MUNICIPAL_PROPERTY_TAX &&
        answer.answerStatus !== ChecklistAnswerStatus.OPEN,
    )
  );
}

type OpenWork = {
  answers: ReadonlyArray<ChecklistAnswer>;
  groupProblems: ReadonlyArray<GroupProblem>;
  neededReviews: ReadonlyArray<ReviewSubject>;
  tasks: ReadonlyArray<InferOutput<typeof analyzedTaskSchema>>;
  uncoveredReviews: ReadonlyArray<ReviewSubject>;
};
