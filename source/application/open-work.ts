import type { InferOutput } from 'valibot';
import type { LotJudgment } from '#source/application/lot-judgment';
import type { LotRecords } from '#source/application/lot-records';
import type { DealMember, Opportunity, StoredDebt } from '#source/application/ports';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { GroupProblem, Member } from '#source/domain/group';
import type { FieldView } from '#source/domain/lot-evidence';
import type { ReviewSubject } from '#source/domain/review';
import type { analyzedTaskSchema } from '#source/domain/tasks';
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
  fields: readonly FieldView[],
): OpenWork {
  const { debts, members, reviews, saleTerms } = records;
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
    bidderId: members.find((member) => member.role === MemberRole.BIDDER)?.personId ?? null,
    concerns: concernsOf(answers),
    conflictingFields: conflictingFields(fields),
    groupProblems: problems,
    hasAuctionDates: (saleTerms?.terms.stages ?? []).length > 0,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    hasSourceLink: opportunity.lot.link.length > 0,
    lotOwnerId: opportunity.createdBy,
    missingInputs: missingInputs(judged.scenario),
    needsPropertyTaxCheck: !isPropertyTaxChecked(debts, answers),
    needsPurchaseStructure: members.length > 1 && opportunity.purchaseStructure == null,
    needsSaleTermsCheck:
      saleTerms != null &&
      needsFreshCheck(
        saleTerms.terms,
        calendarDateOf(saleTerms.checkedAt),
        calendarDateOf(records.now),
      ),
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

export function domainMembers(members: readonly DealMember[]): Member[] {
  return members.map((member) => ({
    maximumContributionInCents: member.maximumContributionInCents,
    role: member.role,
    typedShareInBasisPoints: member.typedShareInBasisPoints,
  }));
}

function isPropertyTaxChecked(
  debts: readonly StoredDebt[],
  answers: readonly ChecklistAnswer[],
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
  answers: readonly ChecklistAnswer[];
  groupProblems: readonly GroupProblem[];
  neededReviews: readonly ReviewSubject[];
  tasks: readonly InferOutput<typeof analyzedTaskSchema>[];
  uncoveredReviews: readonly ReviewSubject[];
};
