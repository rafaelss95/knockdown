import type { DealMember, Opportunity, Person, Ports } from "#source/application/ports.ts";
import type { PurchaseStructure, ShareMode } from "#source/domain/group.ts";
import { requireGroup, requireOpportunity } from "#source/application/access.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { MemberRole } from "#source/domain/group.ts";

export async function joinDeal(ports: Ports, actor: Person, opportunityId: string): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const members = await ports.deals.members(opportunity.id);
  if (members.some((member) => member.personId === actor.id)) {
    return;
  }
  await ports.deals.save(opportunity.id, {
    displayName: actor.displayName,
    joinOrder: members.length + 1,
    maximumContributionInCents: null,
    personId: actor.id,
    role: members.length === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  });
}

export async function addDealMember(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  personId: string,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const people = await ports.groups.members(opportunity.groupId);
  const person = people.find((item) => item.id === personId) ?? null;
  if (person == null) {
    throw new ValidationError(["person"]);
  }
  await joinDeal(ports, person, opportunityId);
}

export async function updateDealMember(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  update: DealMemberUpdate,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const members = await ports.deals.members(opportunity.id);
  const member = members.find((item) => item.personId === update.personId) ?? null;
  if (member == null || !isAmountOrNull(update.maximumContributionInCents)) {
    throw new ValidationError(["member"]);
  }
  if (update.role === MemberRole.BIDDER) {
    for (const other of members.filter((item) => item.role === MemberRole.BIDDER)) {
      await ports.deals.save(opportunity.id, { ...other, role: MemberRole.MEMBER });
    }
  }
  const updated: DealMember = {
    ...member,
    maximumContributionInCents: update.maximumContributionInCents,
    role: update.role,
    typedShareInBasisPoints: update.typedShareInBasisPoints,
  };
  await ports.deals.save(opportunity.id, updated);
  return settleOpportunity(ports, opportunity);
}

export async function leaveDeal(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  personId: string,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  await requireGroup(ports, actor.id, opportunity.groupId);
  await ports.deals.remove(opportunity.id, personId);
}

export async function setShareMode(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  shareMode: ShareMode,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const updated = { ...opportunity, shareMode, updatedAt: ports.clock() };
  await ports.opportunities.update(updated);
  return settleOpportunity(ports, updated);
}

export async function setDealTerms(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  terms: DealTerms,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const updated = {
    ...opportunity,
    exitRule: terms.exitRule.trim(),
    purchaseStructure: terms.purchaseStructure,
    updatedAt: ports.clock(),
  };
  await ports.opportunities.update(updated);
  return updated;
}

function isAmountOrNull(amount: number | null): boolean {
  return amount == null || (Number.isSafeInteger(amount) && amount >= 0);
}

export type DealTerms = {
  exitRule: string;
  purchaseStructure: PurchaseStructure | null;
};

export type DealMemberUpdate = {
  maximumContributionInCents: number | null;
  personId: string;
  role: MemberRole;
  typedShareInBasisPoints: number | null;
};
