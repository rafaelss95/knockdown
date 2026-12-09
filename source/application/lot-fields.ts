import type { Opportunity, Person, Ports } from "#source/application/ports.ts";
import type { Evidence } from "#source/domain/evidence.ts";
import type { FieldVersion } from "#source/domain/lot-evidence.ts";
import type { LotFieldValue } from "#source/domain/lot.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { fieldHistory, fieldProblems } from "#source/domain/lot-evidence.ts";
import { LotField, withFieldValue } from "#source/domain/lot.ts";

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
  return settleOpportunity(ports, updated);
}

export async function lotFieldViews(
  ports: Ports,
  opportunity: Opportunity,
): Promise<LotFieldView[]> {
  const versions = await ports.opportunities.versions(opportunity.id);
  const records = await ports.lotFields.forOpportunity(opportunity.id);
  return Object.values(LotField).map((field) => {
    const history = fieldHistory(field, versions, records);
    return { current: history.at(-1) ?? null, field, history };
  });
}

export type LotFieldView = {
  current: FieldVersion | null;
  field: LotField;
  history: readonly FieldVersion[];
};
