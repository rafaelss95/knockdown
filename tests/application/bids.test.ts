import { expect, test } from 'vitest';
import { editBid, groupBids, recordBid } from '#source/application/bids';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { BidProblem, BidStatus, nextStatuses, PaymentMethod } from '#source/domain/bid';
import { calendarDateOf } from '#source/domain/calendar';
import { GroupRole } from '#source/domain/group';
import { referenceDeal } from '#tests/support/deal-setup';
import { REFERENCE_BID_IN_CENTS } from '#tests/support/reference-example';

const LARGER_BID_SHARE_IN_CENTS = 2_618_560;
const SMALLER_BID_SHARE_IN_CENTS = 2_618_559;
const DEPOSIT_IN_CENTS = 500_000;
const SECOND_STAGE_NUMBER = 2;

test('shows each member the bidder and their own share of a group bid', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  const outsider = await signIn(ports, 'outsider@example.test');
  await ports.groups.addMember(opportunity.groupId, outsider.id, ports.clock(), GroupRole.PARTNER);
  await recordBid(ports, first, opportunity.id, REFERENCE_BID_IN_CENTS, BidStatus.PLANNED);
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
    nextStatuses: nextStatuses(BidStatus.PLANNED),
    registeredOn: calendarDateOf(seenByFirst?.bid.createdAt ?? ''),
  });
});

test('keeps the stage, the deposit, and the payment method of a bid', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const terms = {
    depositInCents: DEPOSIT_IN_CENTS,
    paymentMethod: PaymentMethod.FINANCING,
    stageNumber: SECOND_STAGE_NUMBER,
  };
  const recorded = await recordBid(
    ports,
    first,
    opportunity.id,
    REFERENCE_BID_IN_CENTS,
    BidStatus.PLANNED,
    terms,
  );
  expect(recorded.bid).toMatchObject(terms);
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toMatchObject([terms]);
  await expect(
    recordBid(ports, first, opportunity.id, REFERENCE_BID_IN_CENTS, BidStatus.PLANNED, {
      depositInCents: -1,
      paymentMethod: null,
      stageNumber: null,
    }),
  ).rejects.toThrow(new ValidationError([BidProblem.DEPOSIT]));
});

test('lets the author edit the amount, the status, and the terms of a bid', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  const { bid } = await recordBid(
    ports,
    first,
    opportunity.id,
    REFERENCE_BID_IN_CENTS,
    BidStatus.PLANNED,
  );
  const terms = { depositInCents: DEPOSIT_IN_CENTS, paymentMethod: null, stageNumber: 1 };
  const edited = await editBid(ports, first, opportunity.id, bid.id, {
    amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS,
    status: BidStatus.PLACED,
    terms,
  });
  expect(edited.bid).toMatchObject({
    ...terms,
    amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS,
    status: BidStatus.PLACED,
  });
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toMatchObject([
    { amountInCents: REFERENCE_BID_IN_CENTS + DEPOSIT_IN_CENTS, status: BidStatus.PLACED },
  ]);
  const change = { amountInCents: REFERENCE_BID_IN_CENTS, status: BidStatus.PLACED, terms };
  await expect(editBid(ports, second, opportunity.id, bid.id, change)).rejects.toThrow(
    new ValidationError(['bid-owner']),
  );
  await expect(
    editBid(ports, first, opportunity.id, bid.id, { ...change, amountInCents: 0 }),
  ).rejects.toThrow(new ValidationError(['amount']));
  await expect(
    editBid(ports, first, opportunity.id, bid.id, { ...change, status: BidStatus.PLANNED }),
  ).rejects.toThrow(new ValidationError(['status']));
  await expect(
    editBid(ports, first, opportunity.id, bid.id, {
      ...change,
      terms: { ...terms, depositInCents: -1 },
    }),
  ).rejects.toThrow(new ValidationError([BidProblem.DEPOSIT]));
});
