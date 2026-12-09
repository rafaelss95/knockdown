import { expect, test } from "vitest";
import { groupBids, recordBid } from "#source/application/bids.ts";
import { signIn } from "#source/application/people.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { BidProblem, BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";
import { REFERENCE_BID_IN_CENTS } from "#tests/support/reference-example.ts";

const LARGER_BID_SHARE_IN_CENTS = 2_618_560;
const SMALLER_BID_SHARE_IN_CENTS = 2_618_559;
const DEPOSIT_IN_CENTS = 500_000;
const SECOND_STAGE_NUMBER = 2;

test("shows each member the bidder and their own share of a group bid", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  const outsider = await signIn(ports, "outsider@example.test");
  await ports.groups.addMember(opportunity.groupId, outsider.id, ports.clock());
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
});

test("keeps the stage, the deposit, and the payment method of a bid", async () => {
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
