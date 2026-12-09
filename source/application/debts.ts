import type { Opportunity, Person, Ports, StoredDebt } from "#source/application/ports.ts";
import type { Debt } from "#source/domain/debt.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { debtProblems } from "#source/domain/debt.ts";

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
  await ports.debts.remove(opportunity.id, debtId);
  return settleOpportunity(ports, opportunity);
}
