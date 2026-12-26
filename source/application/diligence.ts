import type { Ports } from '#source/application/ports';
import type { Opportunity, Person, StoredReview } from '#source/application/stored-records';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { ProfessionalReview } from '#source/domain/review';
import { requireOpportunity } from '#source/application/access';
import { auditStamp, memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { checklist } from '#source/domain/diligence';
import { reviewProblems, reviewSubjects } from '#source/domain/review';

export async function answerChecklistItem(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  answer: ChecklistAnswer,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const { saleType } = opportunity.lot;
  if (saleType == null || !checklist(saleType).some((entry) => entry.item === answer.item)) {
    throw new ValidationError(['checklist-item']);
  }
  const cleaned = { ...answer, note: answer.note.trim(), source: answer.source.trim() };
  const now = ports.clock();
  await ports.checklists.save(opportunity.id, cleaned, { at: now, by: actor.id });
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: {
        answerStatus: cleaned.answerStatus,
        item: cleaned.item,
        note: cleaned.note,
        source: cleaned.source,
      },
      kind: ActivityKind.CHECKLIST_ANSWERED,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

export async function recordReview(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  review: ProfessionalReview,
): Promise<StoredReview> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = {
    profession: review.profession,
    professionalName: review.professionalName.trim(),
    registrationNumber: review.registrationNumber.trim(),
    reviewedOn: review.reviewedOn.trim(),
    scope: review.scope.trim(),
    subjects: [...new Set(review.subjects)],
  };
  const problems = reviewProblems(cleaned, reviewSubjects(opportunity.lot.saleType));
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const stamp = auditStamp(ports, actor);
  const stored = { authorName: actor.displayName, id: ports.identifiers(), review: cleaned };
  await ports.reviews.add(opportunity.id, stored, stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: stamp.at,
      entries: {
        profession: cleaned.profession,
        professionalName: cleaned.professionalName,
        reviewedOn: cleaned.reviewedOn,
      },
      kind: ActivityKind.REVIEW_RECORDED,
    }),
  );
  return stored;
}
