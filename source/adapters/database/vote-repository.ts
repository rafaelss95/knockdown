import type { Database, Row } from '#source/adapters/database/database';
import type { StoredVote, VoteRepository } from '#source/application/ports';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';

export function voteRepository(database: Database): VoteRepository {
  return {
    add: async (opportunityId, vote) => {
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
    },
    history: async (opportunityId, subject) => {
      const { results } = await database
        .prepare('SELECT * FROM votes WHERE opportunity_id = ? AND subject = ? ORDER BY id')
        .bind(opportunityId, subject)
        .all();
      return results.map((row) => voteFrom(row));
    },
    historyForGroup: async (groupId, subject) => {
      const { results } = await database
        .prepare(
          `SELECT * FROM votes WHERE subject = ? AND opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY id`,
        )
        .bind(subject, groupId)
        .all();
      return groupedByOpportunity(results, (row) => voteFrom(row));
    },
    latest: async (opportunityId, subject) => {
      const { results } = await database
        .prepare(
          'SELECT votes.* FROM votes WHERE votes.id IN (SELECT MAX(id) FROM votes WHERE opportunity_id = ? AND subject = ? GROUP BY person_id) ORDER BY votes.id',
        )
        .bind(opportunityId, subject)
        .all();
      return results.map((row) => voteFrom(row));
    },
    latestForGroup: async (groupId, subject) => {
      const { results } = await database
        .prepare(
          `SELECT votes.* FROM votes WHERE votes.id IN (SELECT MAX(id) FROM votes WHERE subject = ? AND opportunity_id IN (${GROUP_OPPORTUNITIES}) GROUP BY opportunity_id, person_id) ORDER BY votes.id`,
        )
        .bind(subject, groupId)
        .all();
      return groupedByOpportunity(results, (row) => voteFrom(row));
    },
  };
}

function voteFrom(row: Row): StoredVote {
  return {
    amountInCents: nullableIntegerColumn(row, 'amount_cents'),
    choice: enumMember(Object.values(VoteChoice), textColumn(row, 'choice')),
    createdAt: textColumn(row, 'created_at'),
    personId: textColumn(row, 'person_id'),
    rule: enumMember(Object.values(DecisionRule), textColumn(row, 'rule')),
    subject: enumMember(Object.values(DecisionSubject), textColumn(row, 'subject')),
  };
}
