import type { Person, Ports } from "#source/application/ports.ts";
import type { SaleTerms } from "#source/domain/sale-terms.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { saleTermsProblems } from "#source/domain/sale-terms.ts";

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
  await ports.saleTerms.save(opportunity.id, cleaned, actor.id, ports.clock());
  return cleaned;
}
