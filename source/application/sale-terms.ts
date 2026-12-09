import type { Person, Ports } from "#source/application/ports.ts";
import type { SaleTerms } from "#source/domain/sale-terms.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { emptySaleTerms, saleTermsChanges, saleTermsProblems } from "#source/domain/sale-terms.ts";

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
  const previous = (await ports.saleTerms.find(opportunity.id)) ?? emptySaleTerms();
  const changes = saleTermsChanges(previous, cleaned);
  if (changes.length === 0) {
    return cleaned;
  }
  const now = ports.clock();
  await ports.saleTerms.save(opportunity.id, cleaned, actor.id, now);
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { parts: changes.join(" ") },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.SALE_TERMS_CHANGED,
    opportunityId: opportunity.id,
  });
  return cleaned;
}
