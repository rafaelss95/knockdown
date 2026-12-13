import type { DealMember, Opportunity, Person, Ports } from '#source/application/ports';
import type { PurchaseStructure, ShareMode } from '#source/domain/group';
import { requireAdmin, requireOpportunity } from '#source/application/access';
import { auditStamp, memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, DealChange } from '#source/domain/activity';
import { isBidder, MemberRole } from '#source/domain/group';
import { isShareInBasisPoints } from '#source/domain/money';

export async function joinDeal(ports: Ports, actor: Person, opportunityId: string): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  await addToDeal(ports, actor, opportunity, actor);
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
    throw new ValidationError(['person']);
  }
  await addToDeal(ports, actor, opportunity, person);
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
    throw new ValidationError(['member']);
  }
  const share = update.typedShareInBasisPoints;
  if (share != null && !isShareInBasisPoints(share)) {
    throw new ValidationError(['percentage']);
  }
  const isOwnShare = update.personId === actor.id && update.role === member.role;
  if (!isOwnShare) {
    await requireAdmin(ports, actor.id, opportunity.groupId);
  }
  const stamp = auditStamp(ports, actor);
  const updated: DealMember = {
    ...member,
    maximumContributionInCents: update.maximumContributionInCents,
    role: update.role,
    typedShareInBasisPoints: update.typedShareInBasisPoints,
  };
  const demoted: DealMember[] = [];
  for (const other of members) {
    if (!isBidder(update.role) || !isBidder(other.role) || other.personId === updated.personId) {
      continue;
    }
    demoted.push({ ...other, role: MemberRole.MEMBER });
  }
  await ports.deals.save(opportunity.id, [...demoted, updated], stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.DEAL_CHANGED, stamp.at, {
      change: DealChange.MEMBER_UPDATED,
      maximumContributionInCents: updated.maximumContributionInCents,
      person: updated.displayName,
      role: updated.role,
      typedShareInBasisPoints: updated.typedShareInBasisPoints,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

export async function leaveDeal(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  personId: string,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  if (personId !== actor.id) {
    await requireAdmin(ports, actor.id, opportunity.groupId);
  }
  const members = await ports.deals.members(opportunity.id);
  const leaving = members.find((member) => member.personId === personId) ?? null;
  if (leaving == null) {
    return;
  }
  const stamp = auditStamp(ports, actor);
  await ports.deals.remove(opportunity.id, personId, stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.DEAL_CHANGED, stamp.at, {
      change: DealChange.LEFT,
      person: leaving.displayName,
    }),
  );
}

export async function setShareMode(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  shareMode: ShareMode,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  await requireAdmin(ports, actor.id, opportunity.groupId);
  const updated = { ...opportunity, shareMode, updatedAt: ports.clock() };
  await ports.opportunities.update(updated, { at: updated.updatedAt, by: actor.id });
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.DEAL_CHANGED, updated.updatedAt, {
      change: DealChange.SHARE_MODE,
      shareMode,
    }),
  );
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
  await ports.opportunities.update(updated, { at: updated.updatedAt, by: actor.id });
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.DEAL_CHANGED, updated.updatedAt, {
      change: DealChange.TERMS,
      exitRule: updated.exitRule,
      purchaseStructure: updated.purchaseStructure,
    }),
  );
  return updated;
}

async function addToDeal(
  ports: Ports,
  actor: Person,
  opportunity: Opportunity,
  person: Person,
): Promise<void> {
  const members = await ports.deals.members(opportunity.id);
  if (members.some((member) => member.personId === person.id)) {
    return;
  }
  const stamp = auditStamp(ports, actor);
  const joining: DealMember = {
    displayName: person.displayName,
    joinOrder: members.length + 1,
    maximumContributionInCents: null,
    personId: person.id,
    role: members.length === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  };
  await ports.deals.save(opportunity.id, [joining], stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.DEAL_CHANGED, stamp.at, {
      change: DealChange.JOINED,
      person: person.displayName,
    }),
  );
}

function isAmountOrNull(amount: number | null): boolean {
  return amount == null || (Number.isSafeInteger(amount) && amount >= 0);
}

export type DealTerms = { exitRule: string; purchaseStructure: PurchaseStructure | null };

export type DealMemberUpdate = {
  maximumContributionInCents: number | null;
  personId: string;
  role: MemberRole;
  typedShareInBasisPoints: number | null;
};
