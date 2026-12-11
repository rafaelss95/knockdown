import type { Opportunity, Person, Ports, StoredDebt } from '#source/application/ports.ts';
import type { Debt } from '#source/domain/debt.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { memberActivity } from '#source/application/audit.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { debtProblems, debtTotalInCents } from '#source/domain/debt.ts';

export async function recordDebt(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  debt: Debt,
): Promise<StoredDebt> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = {
    ...debt,
    description: debt.description.trim(),
    referenceDate: debt.referenceDate.trim(),
    source: debt.source.trim(),
  };
  const problems = debtProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const stored = {
    createdAt: ports.clock(),
    createdBy: actor.id,
    debt: cleaned,
    id: ports.identifiers(),
  };
  await ports.debts.add(opportunity.id, stored);
  await ports.activities.add(
    memberActivity(
      actor,
      opportunity,
      ActivityKind.DEBT_RECORDED,
      stored.createdAt,
      debtEntries(cleaned),
    ),
  );
  await settleOpportunity(ports, opportunity);
  return stored;
}

export async function removeDebt(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  debtId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const debts = await ports.debts.forOpportunity(opportunity.id);
  const removed = debts.find((entry) => entry.id === debtId) ?? null;
  if (removed == null) {
    return opportunity;
  }
  await ports.debts.remove(opportunity.id, debtId);
  await ports.activities.add(
    memberActivity(
      actor,
      opportunity,
      ActivityKind.DEBT_REMOVED,
      ports.clock(),
      debtEntries(removed.debt),
    ),
  );
  return settleOpportunity(ports, opportunity);
}

function debtEntries(debt: Debt): DebtEntries {
  return {
    description: debt.description,
    kind: debt.kind,
    payer: debt.payer,
    source: debt.source,
    status: debt.status,
    totalInCents: debtTotalInCents(debt),
    year: debt.year,
  };
}

type DebtEntries = Readonly<Record<string, number | string | null>>;
