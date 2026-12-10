import { expect, test } from 'vitest';
import {
  decisionSubjects,
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  defaultRule,
  tallyVotes,
  VoteChoice,
} from '#source/domain/decision.ts';

const HALF_SHARE_IN_BASIS_POINTS = 5000;
const LARGER_SHARE_IN_BASIS_POINTS = 3000;
const SMALLER_SHARE_IN_BASIS_POINTS = 2000;
const people = [
  { personId: 'first', weight: 1 },
  { personId: 'second', weight: 1 },
  { personId: 'third', weight: 1 },
];
const shareholders = [
  { personId: 'first', weight: HALF_SHARE_IN_BASIS_POINTS },
  { personId: 'second', weight: LARGER_SHARE_IN_BASIS_POINTS },
  { personId: 'third', weight: SMALLER_SHARE_IN_BASIS_POINTS },
];

test('uses the default rules of the decisions record', () => {
  expect(Object.values(DecisionSubject).map((subject) => [subject, defaultRule(subject)])).toEqual([
    [DecisionSubject.ACCEPT_OFFER, DecisionRule.MAJORITY_OF_SHARES],
    [DecisionSubject.ENTER_AUCTION, DecisionRule.EVERYONE],
    [DecisionSubject.RENOVATION_OVER_BUDGET, DecisionRule.MAJORITY_OF_SHARES],
    [DecisionSubject.SET_CEILING, DecisionRule.EVERYONE],
    [DecisionSubject.TRIAGE, DecisionRule.MAJORITY_OF_PEOPLE],
  ]);
});

test('needs every member for a decision that needs everyone', () => {
  const forAll = people.map((person) => ({ choice: VoteChoice.FOR, personId: person.personId }));
  expect(tallyVotes(DecisionRule.EVERYONE, people, forAll).outcome).toBe(DecisionOutcome.APPROVED);
  expect(
    tallyVotes(DecisionRule.EVERYONE, people, [
      { choice: VoteChoice.FOR, personId: 'first' },
      { choice: VoteChoice.AGAINST, personId: 'second' },
    ]),
  ).toEqual({ outcome: DecisionOutcome.REJECTED, pendingPersonIds: ['third'] });
  expect(
    tallyVotes(DecisionRule.EVERYONE, people, [
      { choice: VoteChoice.FOR, personId: 'first' },
      { choice: VoteChoice.FOR, personId: 'second' },
    ]),
  ).toEqual({ outcome: DecisionOutcome.OPEN, pendingPersonIds: ['third'] });
});

test('decides by a majority of people and leaves a tie open', () => {
  const votes = (choices: readonly VoteChoice[]) =>
    choices.map((choice, index) => ({ choice, personId: people[index]?.personId ?? '' }));
  expect(
    tallyVotes(DecisionRule.MAJORITY_OF_PEOPLE, people, votes([VoteChoice.FOR, VoteChoice.FOR]))
      .outcome,
  ).toBe(DecisionOutcome.APPROVED);
  expect(
    tallyVotes(
      DecisionRule.MAJORITY_OF_PEOPLE,
      people,
      votes([VoteChoice.AGAINST, VoteChoice.AGAINST]),
    ).outcome,
  ).toBe(DecisionOutcome.REJECTED);
  expect(
    tallyVotes(
      DecisionRule.MAJORITY_OF_PEOPLE,
      people.slice(0, -1),
      votes([VoteChoice.FOR, VoteChoice.AGAINST]),
    ),
  ).toEqual({ outcome: DecisionOutcome.OPEN, pendingPersonIds: [] });
});

test('decides by a majority of shares', () => {
  const tally = (choices: readonly VoteChoice[]) =>
    tallyVotes(
      DecisionRule.MAJORITY_OF_SHARES,
      shareholders,
      choices.map((choice, index) => ({ choice, personId: shareholders[index]?.personId ?? '' })),
    ).outcome;
  expect({
    half: tally([VoteChoice.FOR]),
    halfAgainst: tally([VoteChoice.AGAINST]),
    majority: tally([VoteChoice.FOR, VoteChoice.FOR]),
    rejected: tally([VoteChoice.AGAINST, VoteChoice.AGAINST]),
  }).toEqual({
    half: DecisionOutcome.OPEN,
    halfAgainst: DecisionOutcome.OPEN,
    majority: DecisionOutcome.APPROVED,
    rejected: DecisionOutcome.REJECTED,
  });
});

test('ignores votes from people outside the group', () => {
  expect(
    tallyVotes(DecisionRule.MAJORITY_OF_PEOPLE, people, [
      { choice: VoteChoice.FOR, personId: 'stranger' },
      { choice: VoteChoice.FOR, personId: 'first' },
    ]),
  ).toEqual({ outcome: DecisionOutcome.OPEN, pendingPersonIds: ['second', 'third'] });
});

test('lists the decision subjects in the order a lot meets them', () => {
  expect(decisionSubjects()).toEqual([
    DecisionSubject.TRIAGE,
    DecisionSubject.SET_CEILING,
    DecisionSubject.ENTER_AUCTION,
    DecisionSubject.RENOVATION_OVER_BUDGET,
    DecisionSubject.ACCEPT_OFFER,
  ]);
  expect(decisionSubjects().toSorted()).toEqual(Object.values(DecisionSubject).toSorted());
});
