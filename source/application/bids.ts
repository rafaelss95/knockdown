import type { InferOutput } from 'valibot';
import {
  array,
  boolean,
  enum_,
  intersect,
  nullable,
  number,
  object,
  pipe,
  readonly,
  string,
} from 'valibot';
import type { LotAnalysis } from '#source/application/analysis';
import type { Bid, DealMember, Opportunity, Person, Ports } from '#source/application/ports';
import type { BidTerms } from '#source/domain/bid';
import type { ShareMode } from '#source/domain/group';
import { requireGroup, requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { auditStamp } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { bidSchema, opportunitySchema } from '#source/application/ports';
import { ValidationError } from '#source/application/validation-error';
import { approvedCeiling } from '#source/application/votes';
import { ActivityKind } from '#source/domain/activity';
import {
  BidProblem,
  BidProgressStatus,
  bidTermsProblems,
  canChangeProgressStatus,
  isAboveCeiling,
  nextProgressStatuses,
  openBidTerms,
} from '#source/domain/bid';
import { calendarDateOf } from '#source/domain/calendar';
import { MemberRole, shareWeights } from '#source/domain/group';
import { splitByWeights } from '#source/domain/money';

export async function recordBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  amountInCents: number,
  progressStatus: BidProgressStatus,
  terms: BidTerms = openBidTerms(),
): Promise<BidRecord> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  if (!Number.isSafeInteger(amountInCents) || amountInCents <= 0) {
    throw new ValidationError(['amount']);
  }
  if (progressStatus !== BidProgressStatus.PLANNED && progressStatus !== BidProgressStatus.PLACED) {
    throw new ValidationError([BidProblem.PROGRESS_STATUS]);
  }
  const problems = bidTermsProblems(terms);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const analysis = await analyzeOpportunity(ports, opportunity, actor.id, amountInCents);
  const ceilingInCents = await bidCeiling(ports, opportunity, analysis);
  const now = ports.clock();
  const bid: Bid = {
    amountInCents,
    ceilingInCents,
    createdAt: now,
    createdBy: actor.id,
    depositInCents: terms.depositInCents,
    id: ports.identifiers(),
    opportunityId: opportunity.id,
    paymentMethod: terms.paymentMethod,
    profitInCents: analysis.evaluation.result?.profitInCents ?? null,
    progressStatus,
    stageNumber: terms.stageNumber,
    updatedAt: now,
  };
  await ports.bids.add(bid);
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { amountInCents, progressStatus },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.BID_RECORDED,
    opportunityId: opportunity.id,
  });
  await settleOpportunity(ports, opportunity);
  return { bid, isAboveCeiling: isAboveCeiling(amountInCents, ceilingInCents) };
}

export async function changeBidProgressStatus(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
  progressStatus: BidProgressStatus,
): Promise<void> {
  const { bid, opportunity } = await foundBid(ports, actor, opportunityId, bidId);
  if (bid == null || !canChangeProgressStatus(bid.progressStatus, progressStatus)) {
    throw new ValidationError([BidProblem.PROGRESS_STATUS]);
  }
  await ports.bids.updateProgressStatus(bid.id, progressStatus, auditStamp(ports, actor));
  await settleOpportunity(ports, opportunity);
}

export async function editBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
  change: BidChange,
): Promise<BidRecord> {
  const { bid, opportunity } = await ownBid(ports, actor, opportunityId, bidId);
  if (!Number.isSafeInteger(change.amountInCents) || change.amountInCents <= 0) {
    throw new ValidationError(['amount']);
  }
  if (
    change.progressStatus !== bid.progressStatus &&
    !canChangeProgressStatus(bid.progressStatus, change.progressStatus)
  ) {
    throw new ValidationError([BidProblem.PROGRESS_STATUS]);
  }
  const problems = bidTermsProblems(change.terms);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const analysis = await analyzeOpportunity(ports, opportunity, actor.id, change.amountInCents);
  const ceilingInCents = await bidCeiling(ports, opportunity, analysis);
  const now = ports.clock();
  const edited: Bid = {
    ...bid,
    amountInCents: change.amountInCents,
    ceilingInCents,
    depositInCents: change.terms.depositInCents,
    paymentMethod: change.terms.paymentMethod,
    profitInCents: analysis.evaluation.result?.profitInCents ?? null,
    progressStatus: change.progressStatus,
    stageNumber: change.terms.stageNumber,
    updatedAt: now,
  };
  await ports.bids.update(edited, { at: now, by: actor.id });
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { amountInCents: change.amountInCents, progressStatus: change.progressStatus },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.BID_EDITED,
    opportunityId: opportunity.id,
  });
  await settleOpportunity(ports, opportunity);
  return { bid: edited, isAboveCeiling: isAboveCeiling(change.amountInCents, ceilingInCents) };
}

async function bidCeiling(
  ports: Ports,
  opportunity: Opportunity,
  analysis: LotAnalysis,
): Promise<number | null> {
  const people = await ports.groups.members(opportunity.groupId);
  const approved = await approvedCeiling(ports, opportunity, people);
  return approved?.amountInCents ?? analysis.ceilingInCents;
}

export async function undoBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
): Promise<void> {
  const { bid, opportunity } = await ownBid(ports, actor, opportunityId, bidId);
  const now = ports.clock();
  await ports.bids.remove(bid.id, { at: now, by: actor.id });
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { amountInCents: bid.amountInCents },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.BID_UNDONE,
    opportunityId: opportunity.id,
  });
}

export async function groupBids(ports: Ports, actor: Person, groupId: string): Promise<GroupBid[]> {
  await requireGroup(ports, actor.id, groupId);
  const bidsByOpportunity = await ports.bids.forGroup(groupId);
  const membersByOpportunity = await ports.deals.membersForGroup(groupId);
  const bids: GroupBid[] = [];
  for (const opportunity of await ports.opportunities.forGroup(groupId)) {
    const members = membersByOpportunity.get(opportunity.id) ?? [];
    const bidder = members.find((member) => member.role === MemberRole.BIDDER) ?? null;
    const isInDeal = members.some((member) => member.personId === actor.id);
    for (const bid of bidsByOpportunity.get(opportunity.id) ?? []) {
      bids.push({
        bid: bidView(bid),
        bidderName: bidder?.displayName ?? null,
        isInDeal,
        myShareInCents: memberShare(members, opportunity.shareMode, actor.id, bid.amountInCents),
        opportunity,
      });
    }
  }
  return bids.toSorted((one, other) => other.bid.createdAt.localeCompare(one.bid.createdAt));
}

function memberShare(
  members: readonly DealMember[],
  mode: ShareMode,
  personId: string,
  amountInCents: number,
): number | null {
  const index = members.findIndex((member) => member.personId === personId);
  const weights = shareWeights(members, mode);
  if (index === -1 || weights == null) {
    return null;
  }
  return splitByWeights(amountInCents, weights)[index] ?? null;
}

export function bidView(bid: Bid): BidView {
  return {
    ...bid,
    isAboveCeiling: isAboveCeiling(bid.amountInCents, bid.ceilingInCents),
    nextProgressStatuses: nextProgressStatuses(bid.progressStatus),
    registeredOn: calendarDateOf(bid.createdAt),
  };
}

async function foundBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
): Promise<FoundBid> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const bids = await ports.bids.forOpportunity(opportunity.id);
  return { bid: bids.find((item) => item.id === bidId) ?? null, opportunity };
}

async function ownBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
): Promise<OwnBid> {
  const { bid, opportunity } = await foundBid(ports, actor, opportunityId, bidId);
  if (bid == null || bid.createdBy !== actor.id) {
    throw new ValidationError(['bid-owner']);
  }
  return { bid, opportunity };
}

export const bidVerdictSchema = object({
  isAboveCeiling: boolean(),
  nextProgressStatuses: pipe(array(enum_(BidProgressStatus)), readonly()),
  registeredOn: string(),
});
export const groupBidSchema = object({
  bid: intersect([bidSchema, bidVerdictSchema]),
  bidderName: nullable(string()),
  isInDeal: boolean(),
  myShareInCents: nullable(number()),
  opportunity: opportunitySchema,
});

export type BidRecord = { bid: Bid; isAboveCeiling: boolean };

export type BidChange = {
  amountInCents: number;
  progressStatus: BidProgressStatus;
  terms: BidTerms;
};

export type BidView = Bid & BidVerdict;

type FoundBid = { bid: Bid | null; opportunity: Opportunity };

type OwnBid = { bid: Bid; opportunity: Opportunity };

type BidVerdict = InferOutput<typeof bidVerdictSchema>;

export type GroupBid = InferOutput<typeof groupBidSchema>;
