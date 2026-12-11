import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import type { Evidence } from '#source/domain/evidence.ts';
import type { LotField, LotFieldValue } from '#source/domain/lot.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { fieldProblems } from '#source/domain/lot-evidence.ts';
import { withFieldValue } from '#source/domain/lot.ts';

export async function recordLotField(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  field: LotField,
  value: LotFieldValue,
  evidence: Evidence,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = { evidenceClass: evidence.evidenceClass, source: evidence.source.trim() };
  const problems = fieldProblems(field, value, cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const now = ports.clock();
  const updated = {
    ...opportunity,
    lot: withFieldValue(opportunity.lot, field, value),
    updatedAt: now,
  };
  await ports.opportunities.update(updated);
  await ports.lotFields.add(opportunity.id, {
    createdAt: now,
    createdBy: actor.id,
    evidence: cleaned,
    field,
    value,
  });
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { fields: field },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.LOT_CHANGED,
    opportunityId: opportunity.id,
  });
  return settleOpportunity(ports, updated);
}
