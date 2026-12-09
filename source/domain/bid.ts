export enum BidStatus {
  LOST = "lost",
  OUTBID = "outbid",
  PLACED = "placed",
  PLANNED = "planned",
  WITHDRAWN = "withdrawn",
  WON = "won",
}

export function nextStatuses(status: BidStatus): readonly BidStatus[] {
  switch (status) {
    case BidStatus.LOST:
    case BidStatus.WITHDRAWN:
    case BidStatus.WON: {
      return [];
    }
    case BidStatus.OUTBID: {
      return [BidStatus.LOST, BidStatus.PLACED];
    }
    case BidStatus.PLACED: {
      return [BidStatus.LOST, BidStatus.OUTBID, BidStatus.WITHDRAWN, BidStatus.WON];
    }
    case BidStatus.PLANNED: {
      return [BidStatus.PLACED, BidStatus.WITHDRAWN];
    }
  }
}

export function canChangeStatus(from: BidStatus, to: BidStatus): boolean {
  return nextStatuses(from).includes(to);
}

export function isAboveCeiling(amountInCents: number, ceilingInCents: number | null): boolean {
  return ceilingInCents != null && amountInCents > ceilingInCents;
}
