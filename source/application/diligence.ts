import type { Opportunity, Person, Ports } from "#source/application/ports.ts";
import type { ChecklistAnswer } from "#source/domain/diligence.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { checklist } from "#source/domain/diligence.ts";

export async function answerChecklistItem(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  answer: ChecklistAnswer,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const { saleType } = opportunity.lot;
  if (saleType == null || !checklist(saleType).some((entry) => entry.item === answer.item)) {
    throw new ValidationError(["checklist-item"]);
  }
  await ports.checklists.save(
    opportunity.id,
    { ...answer, note: answer.note.trim(), source: answer.source.trim() },
    actor.id,
    ports.clock(),
  );
  return settleOpportunity(ports, opportunity);
}
