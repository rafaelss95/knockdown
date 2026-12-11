import type { Database, Row } from '#source/adapters/database/database.ts';
import type { StoredVote, VoteRepository } from '#source/application/ports.ts';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows.ts';
import { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision.ts';

export function voteRepository(database: Database): VoteRepository {
  return {
    add: async (opportunityId, vote) => {
      await database
        .prepare(
          'INSERT INTO votes (opportunity_id, subject, person_id, choice, rule, created_at, amount_cents) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          opportunityId,
          vote.subject,
          vote.personId,
          vote.choice,
          vote.rule,
          vote.createdAt,
          vote.amountInCents,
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
