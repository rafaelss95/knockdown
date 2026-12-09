export enum BidStatus {
  LOST = "lost",
  OUTBID = "outbid",
  PLACED = "placed",
  PLANNED = "planned",
  WITHDRAWN = "withdrawn",
  WON = "won",
}

export enum BidProblem {
  DEPOSIT = "bid-deposit",
  STAGE = "bid-stage",
}

export enum PaymentMethod {
  CASH = "cash",
  FINANCING = "financing",
  INSTALLMENTS = "installments",
}

export function openBidTerms(): BidTerms {
  return { depositInCents: null, paymentMethod: null, stageNumber: null };
}

export function bidTermsProblems(terms: BidTerms): BidProblem[] {
  const problems: BidProblem[] = [];
  const deposit = terms.depositInCents;
  if (deposit != null && (!Number.isSafeInteger(deposit) || deposit < 0)) {
    problems.push(BidProblem.DEPOSIT);
  }
  const stage = terms.stageNumber;
  if (stage != null && (!Number.isSafeInteger(stage) || stage < 1)) {
    problems.push(BidProblem.STAGE);
  }
  return problems;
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

export type BidTerms = {
  depositInCents: number | null;
  paymentMethod: PaymentMethod | null;
  stageNumber: number | null;
};
