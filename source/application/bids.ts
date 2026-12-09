import type { Bid, Person, Ports } from "#source/application/ports.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { analyzeOpportunity } from "#source/application/analysis.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { BidStatus, canChangeStatus, isAboveCeiling } from "#source/domain/bid.ts";

export async function recordBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  amountInCents: number,
  status: BidStatus,
): Promise<BidRecord> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  if (!Number.isSafeInteger(amountInCents) || amountInCents <= 0) {
    throw new ValidationError(["amount"]);
  }
  if (status !== BidStatus.PLANNED && status !== BidStatus.PLACED) {
    throw new ValidationError(["status"]);
  }
  const analysis = await analyzeOpportunity(ports, opportunity, actor.id, amountInCents);
  const now = ports.clock();
  const bid: Bid = {
    amountInCents,
    ceilingInCents: analysis.ceilingInCents,
    createdAt: now,
    createdBy: actor.id,
    id: ports.identifiers(),
    opportunityId: opportunity.id,
    profitInCents: analysis.evaluation.result?.profitInCents ?? null,
    status,
    updatedAt: now,
  };
  await ports.bids.add(bid);
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { amountInCents, status },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.BID_RECORDED,
    opportunityId: opportunity.id,
  });
  await settleOpportunity(ports, opportunity);
  return { bid, isAboveCeiling: isAboveCeiling(amountInCents, analysis.ceilingInCents) };
}

export async function changeBidStatus(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
  status: BidStatus,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const bids = await ports.bids.forOpportunity(opportunity.id);
  const bid = bids.find((item) => item.id === bidId) ?? null;
  if (bid == null || !canChangeStatus(bid.status, status)) {
    throw new ValidationError(["status"]);
  }
  await ports.bids.updateStatus(bid.id, status, ports.clock());
  await settleOpportunity(ports, opportunity);
}

export async function undoBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  bidId: string,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const bids = await ports.bids.forOpportunity(opportunity.id);
  const bid = bids.find((item) => item.id === bidId) ?? null;
  if (bid == null || bid.createdBy !== actor.id) {
    throw new ValidationError(["bid"]);
  }
  await ports.bids.remove(bid.id);
  await ports.activities.add({
    createdAt: ports.clock(),
    createdBy: actor.id,
    detail: { amountInCents: bid.amountInCents },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.BID_UNDONE,
    opportunityId: opportunity.id,
  });
}

export type BidRecord = {
  bid: Bid;
  isAboveCeiling: boolean;
};
