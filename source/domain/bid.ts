export enum BidProgressStatus {
  LOST = 'lost',
  OUTBID = 'outbid',
  PLACED = 'placed',
  PLANNED = 'planned',
  WITHDRAWN = 'withdrawn',
  WON = 'won',
}

export enum BidProblem {
  DEPOSIT = 'bid-deposit',
  PROGRESS_STATUS = 'bid-progress-status',
  STAGE = 'bid-stage',
}

export enum PaymentMethod {
  CASH = 'cash',
  FINANCING = 'financing',
  INSTALLMENTS = 'installments',
}

export function openBidTerms(): BidTerms {
  return { depositInCents: null, paymentMethod: null, stageNumber: null };
}

export function bidTermsProblems(terms: BidTerms): ReadonlyArray<BidProblem> {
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

export function nextProgressStatuses(
  progressStatus: BidProgressStatus,
): ReadonlyArray<BidProgressStatus> {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
      return [];
    case BidProgressStatus.OUTBID:
      return [BidProgressStatus.LOST, BidProgressStatus.PLACED];
    case BidProgressStatus.PLACED:
      return [
        BidProgressStatus.LOST,
        BidProgressStatus.OUTBID,
        BidProgressStatus.WITHDRAWN,
        BidProgressStatus.WON,
      ];
    case BidProgressStatus.PLANNED:
      return [BidProgressStatus.PLACED, BidProgressStatus.WITHDRAWN];
    case BidProgressStatus.WITHDRAWN:
    case BidProgressStatus.WON:
      return [];
  }
}

export function canChangeProgressStatus(from: BidProgressStatus, to: BidProgressStatus): boolean {
  return nextProgressStatuses(from).includes(to);
}

export function isAboveCeiling(amountInCents: number, ceilingInCents: number | null): boolean {
  return ceilingInCents != null && amountInCents > ceilingInCents;
}

export type BidTerms = {
  depositInCents: number | null;
  paymentMethod: PaymentMethod | null;
  stageNumber: number | null;
};
