import type { Database, Row } from '#source/adapters/database/database.ts';
import type { GroupRepository, PurchaseGroup } from '#source/application/ports.ts';
import { assumptionsFromJson, savedSearchFromJson } from '#source/adapters/database/lot-json.ts';
import { personFrom } from '#source/adapters/database/people-repository.ts';
import { enumMember, textColumn } from '#source/adapters/database/rows.ts';
import { DecisionRule, DecisionSubject } from '#source/domain/decision.ts';
import { GroupRole } from '#source/domain/group.ts';

export function groupRepository(database: Database): GroupRepository {
  return {
    addMember: async (groupId, personId, createdAt, role) => {
      await database
        .prepare(
          'INSERT INTO memberships (group_id, person_id, join_order, created_at, role) SELECT ?, ?, COALESCE(MAX(join_order), 0) + 1, ?, ? FROM memberships WHERE group_id = ?',
        )
        .bind(groupId, personId, createdAt, role, groupId)
        .run();
    },
    all: async () => {
      const { results } = await database
        .prepare('SELECT * FROM purchase_groups ORDER BY created_at')
        .all();
      return results.map((row) => groupFrom(row));
    },
    create: async (group, createdBy, createdAt) => {
      await database
        .prepare(
          'INSERT INTO purchase_groups (id, name, saved_search, assumptions, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(
          group.id,
          group.name,
          JSON.stringify(group.savedSearch),
          JSON.stringify(group.assumptions),
          createdAt,
          createdBy,
        )
        .run();
    },
    find: async (groupId) => {
      const row = await database
        .prepare('SELECT * FROM purchase_groups WHERE id = ?')
        .bind(groupId)
        .first();
      return row == null ? null : groupFrom(row);
    },
    forPerson: async (personId) => {
      const { results } = await database
        .prepare(
          'SELECT purchase_groups.* FROM purchase_groups JOIN memberships ON memberships.group_id = purchase_groups.id WHERE memberships.person_id = ? ORDER BY purchase_groups.created_at',
        )
        .bind(personId)
        .all();
      return results.map((row) => groupFrom(row));
    },
    members: async (groupId) => {
      const { results } = await database
        .prepare(
          'SELECT people.*, memberships.role FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id = ? ORDER BY memberships.join_order',
        )
        .bind(groupId)
        .all();
      return results.map((row) => {
        const person = personFrom(row);
        return {
          displayName: person.displayName,
          email: person.email,
          id: person.id,
          role: enumMember(Object.values(GroupRole), textColumn(row, 'role')),
        };
      });
    },
    removeMember: async (groupId, personId) => {
      await database
        .prepare('DELETE FROM memberships WHERE group_id = ? AND person_id = ?')
        .bind(groupId, personId)
        .run();
    },
    rename: async (groupId, name) => {
      await database
        .prepare('UPDATE purchase_groups SET name = ? WHERE id = ?')
        .bind(name, groupId)
        .run();
    },
    rules: async (groupId) => {
      const { results } = await database
        .prepare('SELECT subject, rule FROM decision_rules WHERE group_id = ? ORDER BY subject')
        .bind(groupId)
        .all();
      return results.map((row) => ({
        rule: enumMember(Object.values(DecisionRule), textColumn(row, 'rule')),
        subject: enumMember(Object.values(DecisionSubject), textColumn(row, 'subject')),
      }));
    },
    saveAssumptions: async (groupId, assumptions) => {
      await database
        .prepare('UPDATE purchase_groups SET assumptions = ? WHERE id = ?')
        .bind(JSON.stringify(assumptions), groupId)
        .run();
    },
    saveRule: async (groupId, rule) => {
      await database
        .prepare(
          'INSERT INTO decision_rules (group_id, subject, rule) VALUES (?, ?, ?) ON CONFLICT (group_id, subject) DO UPDATE SET rule = excluded.rule',
        )
        .bind(groupId, rule.subject, rule.rule)
        .run();
    },
    saveSearch: async (groupId, search) => {
      await database
        .prepare('UPDATE purchase_groups SET saved_search = ? WHERE id = ?')
        .bind(JSON.stringify(search), groupId)
        .run();
    },
    setRole: async (groupId, personId, role) => {
      await database
        .prepare('UPDATE memberships SET role = ? WHERE group_id = ? AND person_id = ?')
        .bind(role, groupId, personId)
        .run();
    },
  };
}

function groupFrom(row: Row): PurchaseGroup {
  return {
    assumptions: assumptionsFromJson(textColumn(row, 'assumptions')),
    id: textColumn(row, 'id'),
    name: textColumn(row, 'name'),
    savedSearch: savedSearchFromJson(textColumn(row, 'saved_search')),
  };
}
