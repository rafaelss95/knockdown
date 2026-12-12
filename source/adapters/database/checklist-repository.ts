import type { Database, Row } from '#source/adapters/database/database';
import type { ChecklistRepository } from '#source/application/ports';
import type { ChecklistAnswer } from '#source/domain/diligence';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  textColumn,
} from '#source/adapters/database/rows';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';

export function checklistRepository(database: Database): ChecklistRepository {
  return {
    answers: async (opportunityId) => {
      const { results } = await database
        .prepare('SELECT * FROM checklist_answers WHERE opportunity_id = ? ORDER BY item')
        .bind(opportunityId)
        .all();
      return results.map((row) => answerFrom(row));
    },
    answersForGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT * FROM checklist_answers WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY item`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => answerFrom(row));
    },
    save: async (opportunityId, answer, stamp) => {
      await database
        .prepare(
          'INSERT INTO checklist_answers (opportunity_id, item, answer_status, note, source, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id, item) DO UPDATE SET answer_status = excluded.answer_status, note = excluded.note, source = excluded.source, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(
          opportunityId,
          answer.item,
          answer.answerStatus,
          answer.note,
          answer.source,
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        )
        .run();
    },
  };
}

function answerFrom(row: Row): ChecklistAnswer {
  return {
    answerStatus: enumMember(
      Object.values(ChecklistAnswerStatus),
      textColumn(row, 'answer_status'),
    ),
    item: enumMember(Object.values(ChecklistItem), textColumn(row, 'item')),
    note: textColumn(row, 'note'),
    source: textColumn(row, 'source'),
  };
}
