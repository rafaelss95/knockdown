import type { DetailEntries } from '#source/application/audit';
import type { Ports } from '#source/application/ports';
import type { DealMember, Opportunity, Person } from '#source/application/stored-records';
import type { PurchaseStructure, ShareMode } from '#source/domain/group';
import { requireAdmin, requireOpportunity } from '#source/application/access';
import { auditStamp, memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, DealChange } from '#source/domain/activity';
import { isBidder, MemberRole } from '#source/domain/group';
import { isShareInBasisPoints, isWholeOrNull } from '#source/domain/money';

export async function joinDeal(ports: Ports, actor: Person, opportunityId: string): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const members = await ports.deals.members(opportunity.id);
  if (members.some((member) => member.personId === actor.id)) {
    return;
  }
  const stamp = auditStamp(ports, actor);
  const joining: DealMember = {
    displayName: actor.displayName,
    joinOrder: members.length + 1,
    maximumContributionInCents: null,
    personId: actor.id,
    role: members.length === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  };
  await ports.deals.save(opportunity.id, [joining], stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: stamp.at,
      entries: { change: DealChange.JOINED, person: actor.displayName },
      kind: ActivityKind.DEAL_CHANGED,
    }),
  );
}

function updatedMember(members: ReadonlyArray<DealMember>, update: DealMemberUpdate): DealMember {
  const member = members.find((item) => item.personId === update.personId) ?? null;
  if (member == null || !isWholeOrNull(update.maximumContributionInCents)) {
    throw new ValidationError(['member']);
  }
  const share = update.typedShareInBasisPoints;
  if (share != null && !isShareInBasisPoints(share)) {
    throw new ValidationError(['percentage']);
  }
  return member;
}

function demotedBidders(
  members: ReadonlyArray<DealMember>,
  updated: DealMember,
): ReadonlyArray<DealMember> {
  const demoted: DealMember[] = [];
  for (const other of members) {
    if (!isBidder(updated.role) || !isBidder(other.role) || other.personId === updated.personId) {
      continue;
    }
    demoted.push({ ...other, role: MemberRole.MEMBER });
  }
  return demoted;
}

export async function updateDealMember(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  update: DealMemberUpdate,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const members = await ports.deals.members(opportunity.id);
  const member = updatedMember(members, update);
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
  await ports.deals.save(opportunity.id, [...demotedBidders(members, updated), updated], stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: stamp.at,
      entries: {
        change: DealChange.MEMBER_UPDATED,
        maximumContributionInCents: updated.maximumContributionInCents,
        person: updated.displayName,
        role: updated.role,
        typedShareInBasisPoints: updated.typedShareInBasisPoints,
      },
      kind: ActivityKind.DEAL_CHANGED,
    }),
  );
  return settleOpportunity(ports, opportunity);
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
  await saveDealChange(ports, actor, updated, { change: DealChange.SHARE_MODE, shareMode });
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
  await saveDealChange(ports, actor, updated, {
    change: DealChange.TERMS,
    exitRule: updated.exitRule,
    purchaseStructure: updated.purchaseStructure,
  });
  return updated;
}

async function saveDealChange(
  ports: Ports,
  actor: Person,
  updated: Opportunity,
  entries: DetailEntries,
): Promise<void> {
  await ports.opportunities.update(updated, { at: updated.updatedAt, by: actor.id });
  await ports.activities.add(
    memberActivity(actor, updated, {
      createdAt: updated.updatedAt,
      entries,
      kind: ActivityKind.DEAL_CHANGED,
    }),
  );
}

export type DealMemberUpdate = {
  maximumContributionInCents: number | null;
  personId: string;
  role: MemberRole;
  typedShareInBasisPoints: number | null;
};

export type DealTerms = { exitRule: string; purchaseStructure: PurchaseStructure | null };
