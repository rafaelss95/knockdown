import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import type { RecordReading } from '#source/domain/record-reading.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { memberActivity } from '#source/application/audit.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { recordProblems } from '#source/domain/record-reading.ts';

export async function saveRecordReading(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  reading: RecordReading,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = {
    ...reading,
    flags: [...new Set(reading.flags)],
    source: reading.source.trim(),
  };
  const problems = recordProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const now = ports.clock();
  await ports.opportunities.saveRecordReading(opportunity.id, cleaned, now);
  await ports.activities.add(memberActivity(actor, opportunity, ActivityKind.RECORD_READ, now, {}));
  return settleOpportunity(ports, { ...opportunity, recordReading: cleaned, updatedAt: now });
}
