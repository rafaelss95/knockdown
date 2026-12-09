import { expect, test } from "vitest";
import {
  addDealMember,
  joinDeal,
  leaveDeal,
  setShareMode,
  updateDealMember,
} from "#source/application/deal.ts";
import { signIn } from "#source/application/people.ts";
import { showLot } from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { MemberRole, ShareMode } from "#source/domain/group.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";

const PROPORTIONAL_CEILING_IN_CENTS = 8_642_589;

test("keeps one bidder and lets the group switch the share mode", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  await joinDeal(ports, first, opportunity.id);
  await updateDealMember(ports, first, opportunity.id, {
    maximumContributionInCents: null,
    personId: second.id,
    role: MemberRole.BIDDER,
    typedShareInBasisPoints: null,
  });
  const members = await ports.deals.members(opportunity.id);
  expect(members.map((member) => member.role)).toEqual([
    MemberRole.MEMBER,
    MemberRole.BIDDER,
    MemberRole.MEMBER,
  ]);
  const updated = await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  expect(updated.shareMode).toBe(ShareMode.PROPORTIONAL);
});

test("plans with proportional shares once every contribution is known", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.analysis.groupPlan?.groupBidCeilingInCents).toBe(PROPORTIONAL_CEILING_IN_CENTS);
});

test("adds only group members to a deal and removes them on request", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, , third] = people;
  if (first == null || third == null) {
    return;
  }
  const stranger = await signIn(ports, "stranger@example.test");
  await expect(addDealMember(ports, first, opportunity.id, stranger.id)).rejects.toThrow(
    ValidationError,
  );
  await leaveDeal(ports, first, opportunity.id, third.id);
  await expect(ports.deals.members(opportunity.id)).resolves.toHaveLength(people.length - 1);
  await addDealMember(ports, first, opportunity.id, third.id);
  await expect(ports.deals.members(opportunity.id)).resolves.toHaveLength(people.length);
  await expect(
    updateDealMember(ports, first, opportunity.id, {
      maximumContributionInCents: -1,
      personId: third.id,
      role: MemberRole.MEMBER,
      typedShareInBasisPoints: null,
    }),
  ).rejects.toThrow(ValidationError);
});
