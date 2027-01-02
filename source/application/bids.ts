import type { InferOutput } from 'valibot';
import { boolean, enum_, intersect, nullable, number, object, string } from 'valibot';
import type { LotAnalysis } from '#source/application/analysis';
import type { Ports } from '#source/application/ports';
import type { Bid, DealMember, Opportunity, Person } from '#source/application/stored-records';
import type { BidTerms } from '#source/domain/bid';
import type { ShareMode } from '#source/domain/group';
import { requireGroup, requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { auditStamp, memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { bidSchema, opportunitySchema } from '#source/application/stored-records';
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
import { listSchema } from '#source/domain/list-schema';
import { splitByWeights } from '#source/domain/money';

export async function recordBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  { amountInCents, progressStatus, terms = openBidTerms() }: NewBid,
): Promise<Bid> {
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
    paymentMethod: terms.paymentMethod,
    profitInCents: analysis.evaluation.result?.profitInCents ?? null,
    progressStatus,
    stageNumber: terms.stageNumber,
    updatedAt: now,
  };
  await ports.bids.add(opportunity.id, bid);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: { amountInCents, progressStatus },
      kind: ActivityKind.BID_RECORDED,
    }),
  );
  await settleOpportunity(ports, opportunity);
  return bid;
}

export async function changeBidProgressStatus(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  { bidId, progressStatus }: BidStep,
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
  { bidId, change }: BidEdit,
): Promise<Bid> {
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
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: { amountInCents: change.amountInCents, progressStatus: change.progressStatus },
      kind: ActivityKind.BID_EDITED,
    }),
  );
  await settleOpportunity(ports, opportunity);
  return edited;
}

async function bidCeiling(
  ports: Ports,
  opportunity: Opportunity,
  analysis: LotAnalysis,
): Promise<number | null> {
  const approved = await approvedCeiling(ports, opportunity);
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
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: { amountInCents: bid.amountInCents },
      kind: ActivityKind.BID_UNDONE,
    }),
  );
}

export async function groupBids(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<ReadonlyArray<GroupBid>> {
  await requireGroup(ports, actor.id, groupId);
  const [bidsByOpportunity, membersByOpportunity, opportunities] = await Promise.all([
    ports.bids.forGroup(groupId),
    ports.deals.membersForGroup(groupId),
    ports.opportunities.forGroup(groupId),
  ]);
  const bids: GroupBid[] = [];
  for (const opportunity of opportunities) {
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
  members: ReadonlyArray<DealMember>,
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
  nextProgressStatuses: listSchema(enum_(BidProgressStatus)),
  registeredOn: string(),
});
export const groupBidSchema = object({
  bid: intersect([bidSchema, bidVerdictSchema]),
  bidderName: nullable(string()),
  isInDeal: boolean(),
  myShareInCents: nullable(number()),
  opportunity: opportunitySchema,
});

type BidChange = { amountInCents: number; progressStatus: BidProgressStatus; terms: BidTerms };

type BidEdit = { bidId: string; change: BidChange };

type BidStep = { bidId: string; progressStatus: BidProgressStatus };

type BidVerdict = InferOutput<typeof bidVerdictSchema>;

export type BidView = Bid & BidVerdict;

type FoundBid = { bid: Bid | null; opportunity: Opportunity };

export type GroupBid = InferOutput<typeof groupBidSchema>;

type NewBid = { amountInCents: number; progressStatus: BidProgressStatus; terms?: BidTerms };

type OwnBid = { bid: Bid; opportunity: Opportunity };
