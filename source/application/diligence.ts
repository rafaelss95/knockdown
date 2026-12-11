import type { Opportunity, Person, Ports, StoredReview } from '#source/application/ports.ts';
import type { ChecklistAnswer } from '#source/domain/diligence.ts';
import type { ProfessionalReview } from '#source/domain/review.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { memberActivity } from '#source/application/audit.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { checklist } from '#source/domain/diligence.ts';
import { reviewProblems, reviewSubjects } from '#source/domain/review.ts';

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
  await ports.checklists.save(opportunity.id, cleaned, actor.id, now);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.CHECKLIST_ANSWERED, now, {
      item: cleaned.item,
      note: cleaned.note,
      source: cleaned.source,
      status: cleaned.status,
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
  const stored = {
    authorName: actor.displayName,
    createdAt: ports.clock(),
    createdBy: actor.id,
    id: ports.identifiers(),
    review: cleaned,
  };
  await ports.reviews.add(opportunity.id, stored);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.REVIEW_RECORDED, stored.createdAt, {
      profession: cleaned.profession,
      professionalName: cleaned.professionalName,
      reviewedOn: cleaned.reviewedOn,
    }),
  );
  return stored;
}
