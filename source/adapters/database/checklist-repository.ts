import type { Database, Row } from "#source/adapters/database/database.ts";
import type { ChecklistRepository } from "#source/application/ports.ts";
import type { ChecklistAnswer } from "#source/domain/diligence.ts";
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  textColumn,
} from "#source/adapters/database/rows.ts";
import { ChecklistItem, ChecklistStatus } from "#source/domain/diligence.ts";

export function checklistRepository(database: Database): ChecklistRepository {
  return {
    answers: async (opportunityId) => {
      const { results } = await database
        .prepare("SELECT * FROM checklist_answers WHERE opportunity_id = ? ORDER BY item")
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
    save: async (opportunityId, answer, updatedBy, updatedAt) => {
      await database
        .prepare(
          "INSERT INTO checklist_answers (opportunity_id, item, status, note, source, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id, item) DO UPDATE SET status = excluded.status, note = excluded.note, source = excluded.source, updated_at = excluded.updated_at, updated_by = excluded.updated_by",
        )
        .bind(
          opportunityId,
          answer.item,
          answer.status,
          answer.note,
          answer.source,
          updatedAt,
          updatedBy,
        )
        .run();
    },
  };
}

function answerFrom(row: Row): ChecklistAnswer {
  return {
    item: enumMember(Object.values(ChecklistItem), textColumn(row, "item")),
    note: textColumn(row, "note"),
    source: textColumn(row, "source"),
    status: enumMember(Object.values(ChecklistStatus), textColumn(row, "status")),
  };
}
