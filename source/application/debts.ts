import type { InferOutput } from 'valibot';
import { enum_, intersect, nullable, number, object } from 'valibot';
import type { DetailEntries } from '#source/application/audit';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person, StoredDebt } from '#source/application/stored-records';
import type { Debt } from '#source/domain/debt';
import type { SaleType } from '#source/domain/diligence';
import { requireOpportunity } from '#source/application/access';
import { auditStamp, memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { storedDebtSchema } from '#source/application/stored-records';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import {
  debtLikelihood,
  debtPeriod,
  DebtPeriod,
  debtProblems,
  debtTotalInCents,
  likelihoodEntrySchema,
} from '#source/domain/debt';
import { listSchema } from '#source/domain/list-schema';

const periodOrder = [
  DebtPeriod.BEFORE_ACQUISITION,
  DebtPeriod.ACQUISITION_YEAR,
  DebtPeriod.AFTER_ACQUISITION,
  DebtPeriod.WITHOUT_YEAR,
] as const;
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
  const stamp = auditStamp(ports, actor);
  const stored = { debt: cleaned, id: ports.identifiers() };
  await ports.debts.add(opportunity.id, stored, stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: stamp.at,
      entries: debtEntries(cleaned),
      kind: ActivityKind.DEBT_RECORDED,
    }),
  );
  await settleOpportunity(ports, opportunity);
  return stored;
}

export function debtGroups(
  debts: ReadonlyArray<StoredDebt>,
  acquisitionYear: number | null,
  saleType: SaleType | null,
): ReadonlyArray<DebtGroupView> {
  const views = debts.map((entry) => ({
    ...entry,
    likelihood: debtLikelihood(entry.debt, saleType),
    totalInCents: debtTotalInCents(entry.debt),
  }));
  if (acquisitionYear == null) {
    return [{ debts: views, period: null }];
  }
  const groups: DebtGroupView[] = [];
  for (const period of periodOrder) {
    const members = views.filter((entry) => debtPeriod(entry.debt, acquisitionYear) === period);
    if (members.length === 0) {
      continue;
    }
    groups.push({ debts: members, period });
  }
  return groups;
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
  await ports.debts.remove(opportunity.id, debtId, auditStamp(ports, actor));
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: ports.clock(),
      entries: debtEntries(removed.debt),
      kind: ActivityKind.DEBT_REMOVED,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

function debtEntries(debt: Debt): DetailEntries {
  return {
    description: debt.description,
    kind: debt.kind,
    payer: debt.payer,
    paymentStatus: debt.paymentStatus,
    source: debt.source,
    totalInCents: debtTotalInCents(debt),
    year: debt.year,
  };
}

const debtVerdictSchema = object({ likelihood: likelihoodEntrySchema, totalInCents: number() });
export const debtGroupViewSchema = object({
  debts: listSchema(intersect([storedDebtSchema, debtVerdictSchema])),
  period: nullable(enum_(DebtPeriod)),
});

export type DebtView = StoredDebt & DebtVerdict;

export type DebtGroupView = InferOutput<typeof debtGroupViewSchema>;

type DebtVerdict = InferOutput<typeof debtVerdictSchema>;
