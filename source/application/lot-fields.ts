import type { Opportunity, Person, Ports } from '#source/application/ports';
import type { Evidence } from '#source/domain/evidence';
import type { LotField, LotFieldValue } from '#source/domain/lot';
import { requireOpportunity } from '#source/application/access';
import { memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { withFieldValue } from '#source/domain/lot';
import { fieldProblems } from '#source/domain/lot-evidence';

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
  await ports.opportunities.update(updated, { at: now, by: actor.id });
  await ports.lotFields.add(opportunity.id, {
    createdAt: now,
    createdBy: actor.id,
    evidence: cleaned,
    field,
    value,
  });
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.LOT_CHANGED, now, { fields: field }),
  );
  return settleOpportunity(ports, updated);
}
