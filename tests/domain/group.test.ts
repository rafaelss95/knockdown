import { expect, test } from 'vitest';
import {
  BindingLimit,
  GroupProblem,
  groupPlan,
  groupProblems,
  limitingMembers,
  MemberRole,
  pocketBidLimit,
  pocketCeiling,
  ShareMode,
  shareWeights,
  typedShareGap,
} from '#source/domain/group';
import {
  FIRST_CONTRIBUTION_IN_CENTS,
  FOURTH_CONTRIBUTION_IN_CENTS,
  REFERENCE_BID_IN_CENTS,
  referenceMembers,
  referenceScenario,
  SECOND_CONTRIBUTION_IN_CENTS,
  THIRD_CONTRIBUTION_IN_CENTS,
} from '#tests/support/reference-example';

const MATCHING_CONTRIBUTION_IN_CENTS = 4_500_000;
const LARGE_CONTRIBUTION_IN_CENTS = 6_000_000;
const HUGE_CONTRIBUTION_IN_CENTS = 100_000_000;
const HALF_SHARE_IN_BASIS_POINTS = 5000;
const THIRD_OF_TYPED_SHARES_IN_BASIS_POINTS = 3000;
const FIFTH_SHARE_IN_BASIS_POINTS = 2000;
const UNREACHABLE_TARGET_IN_CENTS = 20_000_000;
const LARGER_THIRD_IN_BASIS_POINTS = 3334;
const SMALLER_THIRD_IN_BASIS_POINTS = 3333;
const LAST_REFERENCE_MEMBER_INDEX = 2;

test('reproduces the group example of the requirements to the cent', () => {
  expect(
    groupPlan(referenceScenario(), REFERENCE_BID_IN_CENTS, referenceMembers(), ShareMode.EQUAL),
  ).toStrictEqual({
    bindingLimit: BindingLimit.POCKET,
    groupBidCeilingInCents: 5_642_589,
    limitingMemberIndexes: [1],
    members: [
      {
        bidShareInCents: 2_618_560,
        cashBeforeSaleInCents: 3_737_697,
        profitShareInCents: 762_304,
        shortfallInCents: 0,
      },
      {
        bidShareInCents: 2_618_559,
        cashBeforeSaleInCents: 3_737_696,
        profitShareInCents: 762_304,
        shortfallInCents: 737_696,
      },
      {
        bidShareInCents: 2_618_559,
        cashBeforeSaleInCents: 3_737_696,
        profitShareInCents: 762_303,
        shortfallInCents: 0,
      },
    ],
    pocketBidLimitInCents: 5_642_589,
    pocketCeilingInCents: 9_000_000,
    sharesInBasisPoints: [
      LARGER_THIRD_IN_BASIS_POINTS,
      SMALLER_THIRD_IN_BASIS_POINTS,
      SMALLER_THIRD_IN_BASIS_POINTS,
    ],
  });
});

test('raises the pocket ceiling with proportional shares', () => {
  expect(
    groupPlan(
      referenceScenario(),
      REFERENCE_BID_IN_CENTS,
      referenceMembers(),
      ShareMode.PROPORTIONAL,
    ),
  ).toMatchObject({
    bindingLimit: BindingLimit.POCKET,
    groupBidCeilingInCents: 8_642_589,
    limitingMemberIndexes: [0, 1, LAST_REFERENCE_MEMBER_INDEX],
    pocketCeilingInCents: 12_000_000,
  });
});

test('adds a fourth member in equal shares', () => {
  const members = referenceMembers([
    FIRST_CONTRIBUTION_IN_CENTS,
    SECOND_CONTRIBUTION_IN_CENTS,
    THIRD_CONTRIBUTION_IN_CENTS,
    FOURTH_CONTRIBUTION_IN_CENTS,
  ]);
  expect(
    groupPlan(referenceScenario(), REFERENCE_BID_IN_CENTS, members, ShareMode.EQUAL),
  ).toMatchObject({
    members: [
      { profitShareInCents: 571_728 },
      { profitShareInCents: 571_728 },
      { profitShareInCents: 571_728 },
      { profitShareInCents: 571_727 },
    ],
    pocketCeilingInCents: 12_000_000,
  });
});

test('says which limit binds the group ceiling', () => {
  const generous = referenceMembers([HUGE_CONTRIBUTION_IN_CENTS, HUGE_CONTRIBUTION_IN_CENTS]);
  const matching = referenceMembers([
    MATCHING_CONTRIBUTION_IN_CENTS,
    THIRD_CONTRIBUTION_IN_CENTS,
    LARGE_CONTRIBUTION_IN_CENTS,
  ]);
  const unreachable = referenceScenario({ targetProfitInCents: UNREACHABLE_TARGET_IN_CENTS });
  expect({
    both: groupPlan(referenceScenario(), REFERENCE_BID_IN_CENTS, matching, ShareMode.EQUAL)
      ?.bindingLimit,
    return: groupPlan(referenceScenario(), REFERENCE_BID_IN_CENTS, generous, ShareMode.EQUAL)
      ?.bindingLimit,
    unreachable: groupPlan(unreachable, REFERENCE_BID_IN_CENTS, generous, ShareMode.EQUAL),
  }).toMatchObject({
    both: BindingLimit.BOTH,
    return: BindingLimit.RETURN,
    unreachable: { bindingLimit: BindingLimit.RETURN, groupBidCeilingInCents: null },
  });
});

test('reads typed shares and reports the gap to a whole', () => {
  const typedShares = [
    HALF_SHARE_IN_BASIS_POINTS,
    THIRD_OF_TYPED_SHARES_IN_BASIS_POINTS,
    FIFTH_SHARE_IN_BASIS_POINTS - 1,
  ];
  const members = typedShares.map((typedShareInBasisPoints, index) => ({
    maximumContributionInCents: null,
    role: roleAt(index),
    typedShareInBasisPoints,
  }));
  expect(typedShareGap(members)).toBe(1);
  expect(groupProblems(members, ShareMode.TYPED)).toStrictEqual([GroupProblem.TYPED_SHARES_TOTAL]);
  expect(shareWeights(members, ShareMode.TYPED)).toStrictEqual([
    HALF_SHARE_IN_BASIS_POINTS,
    THIRD_OF_TYPED_SHARES_IN_BASIS_POINTS,
    FIFTH_SHARE_IN_BASIS_POINTS - 1,
  ]);
});

test('reports group problems', () => {
  const bidder = {
    maximumContributionInCents: FIRST_CONTRIBUTION_IN_CENTS,
    role: MemberRole.BIDDER,
    typedShareInBasisPoints: null,
  };
  const member = { ...bidder, role: MemberRole.MEMBER };
  const missing = { ...member, maximumContributionInCents: null };
  expect(groupProblems([bidder, member], ShareMode.EQUAL)).toStrictEqual([]);
  expect(groupProblems([bidder], ShareMode.EQUAL)).toStrictEqual([GroupProblem.MEMBER_COUNT]);
  expect(groupProblems([member, member], ShareMode.EQUAL)).toStrictEqual([
    GroupProblem.BIDDER_COUNT,
  ]);
  expect(groupProblems([bidder, missing], ShareMode.PROPORTIONAL)).toStrictEqual([
    GroupProblem.MISSING_CONTRIBUTION,
  ]);
});

test('cannot plan without every contribution or a complete scenario', () => {
  const members = [
    ...referenceMembers(),
    { maximumContributionInCents: null, role: MemberRole.MEMBER, typedShareInBasisPoints: null },
  ];
  const weights = [1, 1, 1, 1];
  expect(shareWeights(members, ShareMode.PROPORTIONAL)).toBeNull();
  expect(pocketCeiling(members, weights)).toBeNull();
  expect(limitingMembers(members, weights)).toStrictEqual([]);
  expect(pocketBidLimit(referenceScenario(), members, weights)).toBeNull();
  expect(
    groupPlan(referenceScenario(), REFERENCE_BID_IN_CENTS, members, ShareMode.PROPORTIONAL),
  ).toBeNull();
  expect(
    pocketBidLimit(referenceScenario({ salePriceInCents: null }), referenceMembers(), [1, 1, 1]),
  ).toBeNull();
});

test('ignores a member with no share in the pocket ceiling', () => {
  expect({ ceiling: pocketCeiling(referenceMembers(), [0, 1, 1]) }).toStrictEqual({
    ceiling: 6_000_000,
  });
});

test('rejects shares that add up to nothing', () => {
  expect(shareWeights(referenceMembers(), ShareMode.TYPED)).toBeNull();
});

function roleAt(index: number): MemberRole {
  return index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER;
}
