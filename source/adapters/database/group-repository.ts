import type { Database, Row } from '#source/adapters/database/database';
import type { GroupMember, GroupRepository, PurchaseGroup } from '#source/application/ports';
import { assumptionsFromJson, savedSearchFromJson } from '#source/adapters/database/lot-json';
import { personFrom } from '#source/adapters/database/people-repository';
import { enumMember, textColumn } from '#source/adapters/database/rows';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { GroupRole } from '#source/domain/group';

export function groupRepository(database: Database): GroupRepository {
  return {
    addMember: async (groupId, personId, role, stamp) => {
      await database
        .prepare(
          'INSERT INTO memberships (group_id, person_id, join_order, role, created_at, created_by, updated_at, updated_by) SELECT ?, ?, COALESCE(MAX(join_order), 0) + 1, ?, ?, ?, ?, ? FROM memberships WHERE group_id = ? ON CONFLICT (group_id, person_id) DO UPDATE SET is_deleted = 0, join_order = excluded.join_order, role = excluded.role, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(groupId, personId, role, stamp.at, stamp.by, stamp.at, stamp.by, groupId)
        .run();
    },
    all: async () => {
      const { results } = await database
        .prepare('SELECT * FROM purchase_groups WHERE is_deleted = 0 ORDER BY created_at')
        .all();
      return results.map((row) => groupFrom(row));
    },
    create: async (group, stamp) => {
      await database
        .prepare(
          'INSERT INTO purchase_groups (id, name, saved_search, assumptions, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          group.id,
          group.name,
          JSON.stringify(group.savedSearch),
          JSON.stringify(group.assumptions),
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        )
        .run();
    },
    everyone: async (groupId) => {
      const { results } = await database
        .prepare(
          'SELECT people.* FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id = ? AND memberships.is_deleted = 0 ORDER BY memberships.join_order',
        )
        .bind(groupId)
        .all();
      return results.map((row) => personFrom(row));
    },
    fellowMembers: async (personId) => {
      const { results } = await database
        .prepare(
          'SELECT people.*, memberships.role, memberships.group_id FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id IN (SELECT group_id FROM memberships WHERE person_id = ? AND is_deleted = 0) AND memberships.is_deleted = 0 AND people.account_deleted_at IS NULL ORDER BY memberships.join_order',
        )
        .bind(personId)
        .all();
      const membersByGroup = new Map<string, GroupMember[]>();
      for (const row of results) {
        const groupId = textColumn(row, 'group_id');
        const members = membersByGroup.get(groupId) ?? [];
        members.push(memberFrom(row));
        membersByGroup.set(groupId, members);
      }
      return membersByGroup;
    },
    find: async (groupId) => {
      const row = await database
        .prepare('SELECT * FROM purchase_groups WHERE id = ? AND is_deleted = 0')
        .bind(groupId)
        .first();
      return row == null ? null : groupFrom(row);
    },
    forPerson: async (personId) => {
      const { results } = await database
        .prepare(
          'SELECT purchase_groups.* FROM purchase_groups JOIN memberships ON memberships.group_id = purchase_groups.id WHERE memberships.person_id = ? AND memberships.is_deleted = 0 AND purchase_groups.is_deleted = 0 ORDER BY purchase_groups.created_at',
        )
        .bind(personId)
        .all();
      return results.map((row) => groupFrom(row));
    },
    members: async (groupId) => {
      const { results } = await database
        .prepare(
          'SELECT people.*, memberships.role FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id = ? AND memberships.is_deleted = 0 AND people.account_deleted_at IS NULL ORDER BY memberships.join_order',
        )
        .bind(groupId)
        .all();
      return results.map((row) => memberFrom(row));
    },
    removeMember: async (groupId, personId, stamp) => {
      await database
        .prepare(
          'UPDATE memberships SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ?',
        )
        .bind(stamp.at, stamp.by, groupId, personId)
        .run();
    },
    rename: async (groupId, name, stamp) => {
      await database
        .prepare('UPDATE purchase_groups SET name = ?, updated_at = ?, updated_by = ? WHERE id = ?')
        .bind(name, stamp.at, stamp.by, groupId)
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
    saveAssumptions: async (groupId, assumptions, stamp) => {
      await database
        .prepare(
          'UPDATE purchase_groups SET assumptions = ?, updated_at = ?, updated_by = ? WHERE id = ?',
        )
        .bind(JSON.stringify(assumptions), stamp.at, stamp.by, groupId)
        .run();
    },
    saveRule: async (groupId, rule, stamp) => {
      await database
        .prepare(
          'INSERT INTO decision_rules (group_id, subject, rule, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (group_id, subject) DO UPDATE SET rule = excluded.rule, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(groupId, rule.subject, rule.rule, stamp.at, stamp.by, stamp.at, stamp.by)
        .run();
    },
    saveSearch: async (groupId, search, stamp) => {
      await database
        .prepare(
          'UPDATE purchase_groups SET saved_search = ?, updated_at = ?, updated_by = ? WHERE id = ?',
        )
        .bind(JSON.stringify(search), stamp.at, stamp.by, groupId)
        .run();
    },
    setRole: async (groupId, personId, role, stamp) => {
      await database
        .prepare(
          'UPDATE memberships SET role = ?, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ? AND is_deleted = 0',
        )
        .bind(role, stamp.at, stamp.by, groupId, personId)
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

function memberFrom(row: Row): GroupMember {
  const person = personFrom(row);
  return {
    displayName: person.displayName,
    email: person.email,
    id: person.id,
    role: enumMember(Object.values(GroupRole), textColumn(row, 'role')),
  };
}
