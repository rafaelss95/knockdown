import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import type { SaleTerms } from '#source/domain/sale-terms';
import { requireOpportunity } from '#source/application/access';
import { memberActivity } from '#source/application/audit';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { emptySaleTerms, saleTermsChanges, saleTermsProblems } from '#source/domain/sale-terms';

export async function saveSaleTerms(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  terms: SaleTerms,
): Promise<SaleTerms> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = {
    ...terms,
    auctioneer: terms.auctioneer.trim(),
    commissionRule: terms.commissionRule.trim(),
    declaredDebts: terms.declaredDebts.trim(),
    paymentRules: terms.paymentRules.trim(),
    source: terms.source.trim(),
  };
  const problems = saleTermsProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const previous = await ports.saleTerms.checked(opportunity.id);
  const changes = saleTermsChanges(previous?.terms ?? emptySaleTerms(), cleaned);
  if (previous == null && changes.length === 0) {
    return cleaned;
  }
  const now = ports.clock();
  await ports.saleTerms.save(opportunity.id, cleaned, { at: now, by: actor.id });
  await ports.activities.add(
    changes.length === 0
      ? memberActivity(actor, opportunity, {
          createdAt: now,
          entries: {},
          kind: ActivityKind.SALE_TERMS_CHECKED,
        })
      : memberActivity(actor, opportunity, {
          createdAt: now,
          entries: { parts: changes.join(' ') },
          kind: ActivityKind.SALE_TERMS_CHANGED,
        }),
  );
  return cleaned;
}
