import { expect, test } from 'vitest';
import { editBid, groupBids, recordBid } from '#source/application/bids';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import {
  BidProblem,
  BidProgressStatus,
  nextProgressStatuses,
  PaymentMethod,
} from '#source/domain/bid';
import { calendarDateOf } from '#source/domain/calendar';
import { GroupRole } from '#source/domain/group';
import { referenceDeal } from '#tests/support/deal-setup';
import { REFERENCE_BID_IN_CENTS } from '#tests/support/reference-example';
import { required } from '#tests/support/required';

const LARGER_BID_SHARE_IN_CENTS = 2_618_560;
const SMALLER_BID_SHARE_IN_CENTS = 2_618_559;
const DEPOSIT_IN_CENTS = 500_000;
const SECOND_STAGE_NUMBER = 2;

test('shows each member the bidder and their own share of a group bid', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  const outsider = await signIn(ports, 'outsider@example.test');
  await ports.groups.addMember(opportunity.groupId, outsider.id, GroupRole.PARTNER, {
    at: ports.clock(),
    by: first.id,
  });
  await recordBid(ports, first, opportunity.id, {
    amountInCents: REFERENCE_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
  });
  const [seenByFirst] = await groupBids(ports, first, opportunity.groupId);
  const [seenBySecond] = await groupBids(ports, second, opportunity.groupId);
  const [seenByOutsider] = await groupBids(ports, outsider, opportunity.groupId);
  expect(seenByFirst).toMatchObject({
    bidderName: first.displayName,
    isInDeal: true,
    myShareInCents: LARGER_BID_SHARE_IN_CENTS,
  });
  expect(seenBySecond).toMatchObject({
    bidderName: first.displayName,
    myShareInCents: SMALLER_BID_SHARE_IN_CENTS,
  });
  expect(seenByOutsider).toMatchObject({ isInDeal: false, myShareInCents: null });
  expect(seenByFirst?.bid).toMatchObject({
    isAboveCeiling: true,
    nextProgressStatuses: nextProgressStatuses(BidProgressStatus.PLANNED),
    registeredOn: calendarDateOf(required(seenByFirst?.bid.createdAt)),
  });
});

test('keeps the stage, the deposit, and the payment method of a bid', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const terms = {
    depositInCents: DEPOSIT_IN_CENTS,
    paymentMethod: PaymentMethod.FINANCING,
    stageNumber: SECOND_STAGE_NUMBER,
  };
  const recorded = await recordBid(ports, first, opportunity.id, {
    amountInCents: REFERENCE_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
    terms,
  });
  expect(recorded).toMatchObject(terms);
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toMatchObject([terms]);
  await expect(
    recordBid(ports, first, opportunity.id, {
      amountInCents: REFERENCE_BID_IN_CENTS,
      progressStatus: BidProgressStatus.PLANNED,
      terms: { depositInCents: -1, paymentMethod: null, stageNumber: null },
    }),
  ).rejects.toThrow(new ValidationError([BidProblem.DEPOSIT]));
});

test('lets the author edit the amount, the progress status, and the terms of a bid', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const bid = await recordBid(ports, first, opportunity.id, {
    amountInCents: REFERENCE_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
  });
  const terms = { depositInCents: DEPOSIT_IN_CENTS, paymentMethod: null, stageNumber: 1 };
  const edited = await editBid(ports, first, opportunity.id, {
    bidId: bid.id,
    change: {
      amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS,
      progressStatus: BidProgressStatus.PLACED,
      terms,
    },
  });
  expect(edited).toMatchObject({
    ...terms,
    amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
  });
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toMatchObject([
    {
      amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS,
      progressStatus: BidProgressStatus.PLACED,
    },
  ]);
});

test('refuses the edit of a bid by another member or with a value it cannot take', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  const bid = await recordBid(ports, first, opportunity.id, {
    amountInCents: REFERENCE_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
  });
  const terms = { depositInCents: DEPOSIT_IN_CENTS, paymentMethod: null, stageNumber: 1 };
  const change = {
    amountInCents: REFERENCE_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
    terms,
  };
  await expect(editBid(ports, second, opportunity.id, { bidId: bid.id, change })).rejects.toThrow(
    new ValidationError(['bid-owner']),
  );
  await expect(
    editBid(ports, first, opportunity.id, {
      bidId: bid.id,
      change: { ...change, amountInCents: 0 },
    }),
  ).rejects.toThrow(new ValidationError(['amount']));
  await expect(
    editBid(ports, first, opportunity.id, {
      bidId: bid.id,
      change: { ...change, progressStatus: BidProgressStatus.PLANNED },
    }),
  ).rejects.toThrow(new ValidationError([BidProblem.PROGRESS_STATUS]));
  await expect(
    editBid(ports, first, opportunity.id, {
      bidId: bid.id,
      change: { ...change, terms: { ...terms, depositInCents: -1 } },
    }),
  ).rejects.toThrow(new ValidationError([BidProblem.DEPOSIT]));
});
