import type { Database, Row } from '#source/adapters/database/database';
import type { ChecklistRepository } from '#source/application/ports';
import type { ChecklistAnswer } from '#source/domain/diligence';
import {
  enumColumn,
  GROUP_OPPORTUNITIES,
  groupedBy,
  textColumn,
} from '#source/adapters/database/rows';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';

export function checklistRepository(database: Database): ChecklistRepository {
  return {
    answers: async (opportunityId): Promise<ReadonlyArray<ChecklistAnswer>> => {
      const { results } = await database
        .prepare('SELECT * FROM checklist_answers WHERE opportunity_id = ? ORDER BY item')
        .bind(opportunityId)
        .all();
      return results.map((row) => answerFrom(row));
    },
    answersForGroup: async (
      groupId,
    ): Promise<ReadonlyMap<string, ReadonlyArray<ChecklistAnswer>>> => {
      const { results } = await database
        .prepare(
          `SELECT * FROM checklist_answers WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY item`,
        )
        .bind(groupId)
        .all();
      return groupedBy(results, 'opportunity_id', (row) => answerFrom(row));
    },
    save: async (opportunityId, answer, stamp): Promise<void> => {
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
    answerStatus: enumColumn(Object.values(ChecklistAnswerStatus), row, 'answer_status'),
    item: enumColumn(Object.values(ChecklistItem), row, 'item'),
    note: textColumn(row, 'note'),
    source: textColumn(row, 'source'),
  };
}
