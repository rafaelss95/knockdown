import { expect, test } from 'vitest';
import {
  BidProblem,
  BidProgressStatus,
  bidTermsProblems,
  canChangeProgressStatus,
  isAboveCeiling,
  nextProgressStatuses,
  openBidTerms,
  PaymentMethod,
} from '#source/domain/bid';

const CEILING_IN_CENTS = 5_642_589;

test('allows only the status changes of a real auction', () => {
  expect(
    Object.values(BidProgressStatus).map((progressStatus) => [
      progressStatus,
      nextProgressStatuses(progressStatus),
    ]),
  ).toStrictEqual([
    [BidProgressStatus.LOST, []],
    [BidProgressStatus.OUTBID, [BidProgressStatus.LOST, BidProgressStatus.PLACED]],
    [
      BidProgressStatus.PLACED,
      [
        BidProgressStatus.LOST,
        BidProgressStatus.OUTBID,
        BidProgressStatus.WITHDRAWN,
        BidProgressStatus.WON,
      ],
    ],
    [BidProgressStatus.PLANNED, [BidProgressStatus.PLACED, BidProgressStatus.WITHDRAWN]],
    [BidProgressStatus.WITHDRAWN, []],
    [BidProgressStatus.WON, []],
  ]);
  expect(canChangeProgressStatus(BidProgressStatus.PLANNED, BidProgressStatus.PLACED)).toBe(true);
  expect(canChangeProgressStatus(BidProgressStatus.PLANNED, BidProgressStatus.WON)).toBe(false);
});

test('alerts a bid above the group ceiling', () => {
  expect({
    above: isAboveCeiling(CEILING_IN_CENTS + 1, CEILING_IN_CENTS),
    at: isAboveCeiling(CEILING_IN_CENTS, CEILING_IN_CENTS),
    unknown: isAboveCeiling(CEILING_IN_CENTS, null),
  }).toStrictEqual({ above: true, at: false, unknown: false });
});

test('accepts open bid terms and refuses a negative deposit or a stage below one', () => {
  expect(bidTermsProblems(openBidTerms())).toStrictEqual([]);
  expect(
    bidTermsProblems({ depositInCents: 0, paymentMethod: PaymentMethod.CASH, stageNumber: 1 }),
  ).toStrictEqual([]);
  expect(
    bidTermsProblems({ depositInCents: -1, paymentMethod: null, stageNumber: 0 }),
  ).toStrictEqual([BidProblem.DEPOSIT, BidProblem.STAGE]);
});
