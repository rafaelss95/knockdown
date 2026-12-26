import type { Database, Row } from '#source/adapters/database/database';
import type { StoredVote, VoteRepository } from '#source/application/ports';
import {
  enumColumn,
  GROUP_OPPORTUNITIES,
  groupedBy,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';

export function voteRepository(database: Database): VoteRepository {
  return {
    add: addVote(database),
    history: voteHistory(database),
    historyForGroup: voteHistoryOfGroup(database),
    latest: latestVotes(database),
    latestForGroup: latestVotesOfGroup(database),
  };
}

function addVote(database: Database): VoteRepository['add'] {
  return async (opportunityId, vote): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO votes (opportunity_id, subject, person_id, choice, rule, amount_cents, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        opportunityId,
        vote.subject,
        vote.personId,
        vote.choice,
        vote.rule,
        vote.amountInCents,
        vote.createdAt,
        vote.personId,
        vote.createdAt,
        vote.personId,
      )
      .run();
  };
}

function voteHistory(database: Database): VoteRepository['history'] {
  return async (opportunityId, subject): Promise<ReadonlyArray<StoredVote>> => {
    const { results } = await database
      .prepare('SELECT * FROM votes WHERE opportunity_id = ? AND subject = ? ORDER BY id')
      .bind(opportunityId, subject)
      .all();
    return results.map((row) => voteFrom(row));
  };
}

function voteHistoryOfGroup(database: Database): VoteRepository['historyForGroup'] {
  return async (groupId, subject): Promise<ReadonlyMap<string, ReadonlyArray<StoredVote>>> => {
    const { results } = await database
      .prepare(
        `SELECT * FROM votes WHERE subject = ? AND opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY id`,
      )
      .bind(subject, groupId)
      .all();
    return groupedBy(results, 'opportunity_id', (row) => voteFrom(row));
  };
}

function latestVotes(database: Database): VoteRepository['latest'] {
  return async (opportunityId, subject): Promise<ReadonlyArray<StoredVote>> => {
    const { results } = await database
      .prepare(
        'SELECT votes.* FROM votes WHERE votes.id IN (SELECT MAX(id) FROM votes WHERE opportunity_id = ? AND subject = ? GROUP BY person_id) ORDER BY votes.id',
      )
      .bind(opportunityId, subject)
      .all();
    return results.map((row) => voteFrom(row));
  };
}

function latestVotesOfGroup(database: Database): VoteRepository['latestForGroup'] {
  return async (groupId, subject): Promise<ReadonlyMap<string, ReadonlyArray<StoredVote>>> => {
    const { results } = await database
      .prepare(
        `SELECT votes.* FROM votes WHERE votes.id IN (SELECT MAX(id) FROM votes WHERE subject = ? AND opportunity_id IN (${GROUP_OPPORTUNITIES}) GROUP BY opportunity_id, person_id) ORDER BY votes.id`,
      )
      .bind(subject, groupId)
      .all();
    return groupedBy(results, 'opportunity_id', (row) => voteFrom(row));
  };
}

function voteFrom(row: Row): StoredVote {
  return {
    amountInCents: nullableIntegerColumn(row, 'amount_cents'),
    choice: enumColumn(Object.values(VoteChoice), row, 'choice'),
    createdAt: textColumn(row, 'created_at'),
    personId: textColumn(row, 'person_id'),
    rule: enumColumn(Object.values(DecisionRule), row, 'rule'),
    subject: enumColumn(Object.values(DecisionSubject), row, 'subject'),
  };
}
