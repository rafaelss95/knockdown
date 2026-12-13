import type { InferOutput } from 'valibot';
import { array, enum_, nullable, number, object, pipe, readonly } from 'valibot';
import type { Scenario, ScenarioResult } from '#source/domain/scenario';
import { largestSatisfying } from '#source/domain/bisection';
import { returnCeiling } from '#source/domain/ceiling';
import { isPaidBeforeSale } from '#source/domain/cost-line';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { flooredQuotient, splitByWeights, wholeInBasisPoints } from '#source/domain/money';
import { evaluateScenario } from '#source/domain/scenario';

export const maximumGroupNameLength = textLimits[TextKind.NAME].maximumLength;
export const MINIMUM_MEMBER_COUNT = 2;
const ZERO_WEIGHT = 0n;

export enum BindingLimit {
  BOTH = 'both',
  POCKET = 'pocket',
  RETURN = 'return',
}

export enum GroupProblem {
  BIDDER_COUNT = 'bidder-count',
  MEMBER_COUNT = 'member-count',
  MISSING_CONTRIBUTION = 'missing-contribution',
  TYPED_SHARES_TOTAL = 'typed-shares-total',
}

export enum AccountProblem {
  LAST_ADMIN = 'account-last-admin',
}

export enum GroupRole {
  ADMIN = 'admin',
  PARTNER = 'partner',
}

export enum GroupSettingsProblem {
  ADMIN_ONLY = 'admin-only',
  LAST_ADMIN = 'last-admin',
  NAME = 'group-name',
  ROLE = 'group-role',
}

export enum MemberRole {
  BIDDER = 'bidder',
  MEMBER = 'member',
}

export enum PurchaseStructure {
  ALL_ON_RECORD = 'all-on-record',
  COMPANY = 'company',
  HOLDER_WITH_CONTRACT = 'holder-with-contract',
}

export enum ShareMode {
  EQUAL = 'equal',
  PROPORTIONAL = 'proportional',
  TYPED = 'typed',
}

export function isBidder(role: MemberRole): boolean {
  switch (role) {
    case MemberRole.BIDDER:
      return true;
    case MemberRole.MEMBER:
      return false;
  }
}

export function isGroupName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= maximumGroupNameLength;
}

export function groupProblems(members: readonly Member[], mode: ShareMode): GroupProblem[] {
  const problems: GroupProblem[] = [];
  if (members.length < MINIMUM_MEMBER_COUNT) {
    problems.push(GroupProblem.MEMBER_COUNT);
  }
  if (members.filter((member) => member.role === MemberRole.BIDDER).length !== 1) {
    problems.push(GroupProblem.BIDDER_COUNT);
  }
  if (mode === ShareMode.PROPORTIONAL && !hasEveryContribution(members)) {
    problems.push(GroupProblem.MISSING_CONTRIBUTION);
  }
  if (mode === ShareMode.TYPED && typedShareGap(members) !== 0) {
    problems.push(GroupProblem.TYPED_SHARES_TOTAL);
  }
  return problems;
}

export function typedShareGap(members: readonly Member[]): number {
  const typedTotal = members.reduce(
    (accumulator, member) => accumulator + (member.typedShareInBasisPoints ?? 0),
    0,
  );
  return wholeInBasisPoints() - typedTotal;
}

export function shareWeights(members: readonly Member[], mode: ShareMode): number[] | null {
  switch (mode) {
    case ShareMode.EQUAL:
      return members.map(() => 1);
    case ShareMode.PROPORTIONAL:
      return weightsFrom(members.map((member) => member.maximumContributionInCents));
    case ShareMode.TYPED:
      return weightsFrom(members.map((member) => member.typedShareInBasisPoints));
  }
}

function sharesInBasisPoints(weights: readonly number[]): number[] {
  return splitByWeights(wholeInBasisPoints(), weights);
}

export function pocketCeiling(
  members: readonly Member[],
  weights: readonly number[],
): number | null {
  const totalWeight = sum(weights);
  let ceiling: number | null = null;
  for (const [index, member] of members.entries()) {
    const weight = weights[index] ?? 0;
    const contribution = member.maximumContributionInCents;
    if (contribution == null) {
      return null;
    }
    if (weight === 0) {
      continue;
    }
    const fundable = Number(
      flooredQuotient(BigInt(contribution) * BigInt(totalWeight), BigInt(weight)),
    );
    ceiling = ceiling == null ? fundable : Math.min(ceiling, fundable);
  }
  return ceiling;
}

export function limitingMembers(members: readonly Member[], weights: readonly number[]): number[] {
  const ceiling = pocketCeiling(members, weights);
  if (ceiling == null) {
    return [];
  }
  const totalWeight = BigInt(sum(weights));
  const limiting: number[] = [];
  for (const [index, member] of members.entries()) {
    const weight = BigInt(weights[index] ?? 0);
    const contribution = BigInt(member.maximumContributionInCents ?? 0);
    if (
      weight > ZERO_WEIGHT &&
      flooredQuotient(contribution * totalWeight, weight) === BigInt(ceiling)
    ) {
      limiting.push(index);
    }
  }
  return limiting;
}

export function pocketBidLimit(
  scenario: Scenario,
  members: readonly Member[],
  weights: readonly number[],
): number | null {
  const ceiling = pocketCeiling(members, weights);
  if (ceiling == null || evaluateScenario(scenario, 0).result == null) {
    return null;
  }
  return largestSatisfying(0, ceiling, (bidInCents) =>
    fitsEveryPocket(evaluateScenario(scenario, bidInCents).result, members, weights),
  );
}

export function groupPlan(
  scenario: Scenario,
  bidInCents: number,
  members: readonly Member[],
  mode: ShareMode,
): GroupPlan | null {
  const weights = shareWeights(members, mode);
  const result = evaluateScenario(scenario, bidInCents).result;
  if (weights == null || result == null) {
    return null;
  }
  const returnLimit = returnCeiling(scenario);
  const pocketLimit = pocketBidLimit(scenario, members, weights);
  return {
    bindingLimit: bindingLimit(returnLimit, pocketLimit),
    groupBidCeilingInCents: lowerLimit(returnLimit, pocketLimit),
    limitingMemberIndexes: limitingMembers(members, weights),
    members: memberPlans(scenario, result, members, weights),
    pocketBidLimitInCents: pocketLimit,
    pocketCeilingInCents: pocketCeiling(members, weights),
    returnCeilingInCents: returnLimit,
    sharesInBasisPoints: sharesInBasisPoints(weights),
  };
}

function memberPlans(
  scenario: Scenario,
  result: ScenarioResult,
  members: readonly Member[],
  weights: readonly number[],
): MemberPlan[] {
  const bidShares = splitByWeights(result.bidInCents, weights);
  const profitShares = splitByWeights(result.profitInCents, weights);
  const cashShares = [...bidShares];
  for (const [lineIndex, line] of scenario.costLines.entries()) {
    if (!isPaidBeforeSale(line.timing)) {
      continue;
    }
    const lineShares = splitByWeights(result.lineAmountsInCents[lineIndex] ?? 0, weights);
    for (const [memberIndex, share] of lineShares.entries()) {
      cashShares[memberIndex] = (cashShares[memberIndex] ?? 0) + share;
    }
  }
  return members.map((member, index) => {
    const cashBeforeSaleInCents = cashShares[index] ?? 0;
    const contribution = member.maximumContributionInCents;
    return {
      bidShareInCents: bidShares[index] ?? 0,
      cashBeforeSaleInCents,
      profitShareInCents: profitShares[index] ?? 0,
      shortfallInCents:
        contribution == null ? null : Math.max(0, cashBeforeSaleInCents - contribution),
    };
  });
}

function fitsEveryPocket(
  result: ScenarioResult | null,
  members: readonly Member[],
  weights: readonly number[],
): boolean {
  if (result == null) {
    return false;
  }
  const totalWeight = BigInt(sum(weights));
  const cash = BigInt(result.cashBeforeSaleInCents);
  return members.every(
    (member, index) =>
      BigInt(weights[index] ?? 0) * cash <=
      BigInt(member.maximumContributionInCents ?? 0) * totalWeight,
  );
}

function bindingLimit(returnLimit: number | null, pocketLimit: number | null): BindingLimit {
  if (returnLimit == null || pocketLimit == null) {
    return returnLimit == null ? BindingLimit.RETURN : BindingLimit.POCKET;
  }
  if (returnLimit === pocketLimit) {
    return BindingLimit.BOTH;
  }
  return returnLimit < pocketLimit ? BindingLimit.RETURN : BindingLimit.POCKET;
}

function lowerLimit(returnLimit: number | null, pocketLimit: number | null): number | null {
  if (returnLimit == null || pocketLimit == null) {
    return null;
  }
  return Math.min(returnLimit, pocketLimit);
}

function weightsFrom(values: readonly (number | null)[]): number[] | null {
  const weights: number[] = [];
  for (const weight of values) {
    if (weight == null || weight < 0) {
      return null;
    }
    weights.push(weight);
  }
  return sum(weights) > 0 ? weights : null;
}

function hasEveryContribution(members: readonly Member[]): boolean {
  return members.every(
    (member) => member.maximumContributionInCents != null && member.maximumContributionInCents > 0,
  );
}

function sum(values: readonly number[]): number {
  return values.reduce((accumulator, item) => accumulator + item, 0);
}

const memberPlanSchema = object({
  bidShareInCents: number(),
  cashBeforeSaleInCents: number(),
  profitShareInCents: number(),
  shortfallInCents: nullable(number()),
});
export const groupPlanSchema = object({
  bindingLimit: enum_(BindingLimit),
  groupBidCeilingInCents: nullable(number()),
  limitingMemberIndexes: pipe(array(number()), readonly()),
  members: pipe(array(memberPlanSchema), readonly()),
  pocketBidLimitInCents: nullable(number()),
  pocketCeilingInCents: nullable(number()),
  returnCeilingInCents: nullable(number()),
  sharesInBasisPoints: pipe(array(number()), readonly()),
});

export type Member = {
  maximumContributionInCents: number | null;
  role: MemberRole;
  typedShareInBasisPoints: number | null;
};

export type GroupPlan = InferOutput<typeof groupPlanSchema>;

type MemberPlan = InferOutput<typeof memberPlanSchema>;
