import type { Database, Row } from '#source/adapters/database/database';
import type { GroupMember, GroupRepository } from '#source/application/ports';
import type { GroupRule, Person, PurchaseGroup } from '#source/application/stored-records';
import { assumptionsFromJson, savedSearchFromJson } from '#source/adapters/database/lot-json';
import { personFrom } from '#source/adapters/database/people-repository';
import { enumColumn, groupedBy, textColumn } from '#source/adapters/database/rows';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { GroupRole } from '#source/domain/group';

export function groupRepository(database: Database): GroupRepository {
  return {
    addMember: addMember(database),
    all: allGroups(database),
    create: createGroup(database),
    everyone: everyoneInGroup(database),
    fellowMembers: fellowMembers(database),
    find: findGroup(database),
    forPerson: groupsOfPerson(database),
    members: groupMembers(database),
    removeMember: removeMember(database),
    rename: renameGroup(database),
    rules: groupRules(database),
    saveAssumptions: saveAssumptions(database),
    saveRule: saveRule(database),
    saveSearch: saveSearch(database),
    setRole: setRole(database),
  };
}

function addMember(database: Database): GroupRepository['addMember'] {
  return async (groupId, personId, role, stamp): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO memberships (group_id, person_id, join_order, role, created_at, created_by, updated_at, updated_by) SELECT ?, ?, COALESCE(MAX(join_order), 0) + 1, ?, ?, ?, ?, ? FROM memberships WHERE group_id = ? ON CONFLICT (group_id, person_id) DO UPDATE SET is_deleted = 0, join_order = excluded.join_order, role = excluded.role, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
      )
      .bind(groupId, personId, role, stamp.at, stamp.by, stamp.at, stamp.by, groupId)
      .run();
  };
}

function allGroups(database: Database): GroupRepository['all'] {
  return async (): Promise<ReadonlyArray<PurchaseGroup>> => {
    const { results } = await database
      .prepare('SELECT * FROM purchase_groups WHERE is_deleted = 0 ORDER BY created_at')
      .all();
    return results.map((row) => groupFrom(row));
  };
}

function createGroup(database: Database): GroupRepository['create'] {
  return async (group, stamp): Promise<void> => {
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
  };
}

function everyoneInGroup(database: Database): GroupRepository['everyone'] {
  return async (groupId): Promise<ReadonlyArray<Person>> => {
    const { results } = await database
      .prepare(
        'SELECT people.* FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id = ? AND memberships.is_deleted = 0 ORDER BY memberships.join_order',
      )
      .bind(groupId)
      .all();
    return results.map((row) => personFrom(row));
  };
}

function fellowMembers(database: Database): GroupRepository['fellowMembers'] {
  return async (personId): Promise<ReadonlyMap<string, ReadonlyArray<GroupMember>>> => {
    const { results } = await database
      .prepare(
        'SELECT people.*, memberships.role, memberships.group_id FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id IN (SELECT group_id FROM memberships WHERE person_id = ? AND is_deleted = 0) AND memberships.is_deleted = 0 AND people.account_deleted_at IS NULL ORDER BY memberships.join_order',
      )
      .bind(personId)
      .all();
    return groupedBy(results, 'group_id', (row) => memberFrom(row));
  };
}

function findGroup(database: Database): GroupRepository['find'] {
  return async (groupId): Promise<PurchaseGroup | null> => {
    const row = await database
      .prepare('SELECT * FROM purchase_groups WHERE id = ? AND is_deleted = 0')
      .bind(groupId)
      .first();
    return row == null ? null : groupFrom(row);
  };
}

function groupsOfPerson(database: Database): GroupRepository['forPerson'] {
  return async (personId): Promise<ReadonlyArray<PurchaseGroup>> => {
    const { results } = await database
      .prepare(
        'SELECT purchase_groups.* FROM purchase_groups JOIN memberships ON memberships.group_id = purchase_groups.id WHERE memberships.person_id = ? AND memberships.is_deleted = 0 AND purchase_groups.is_deleted = 0 ORDER BY purchase_groups.created_at',
      )
      .bind(personId)
      .all();
    return results.map((row) => groupFrom(row));
  };
}

function groupMembers(database: Database): GroupRepository['members'] {
  return async (groupId): Promise<ReadonlyArray<GroupMember>> => {
    const { results } = await database
      .prepare(
        'SELECT people.*, memberships.role FROM people JOIN memberships ON memberships.person_id = people.id WHERE memberships.group_id = ? AND memberships.is_deleted = 0 AND people.account_deleted_at IS NULL ORDER BY memberships.join_order',
      )
      .bind(groupId)
      .all();
    return results.map((row) => memberFrom(row));
  };
}

function removeMember(database: Database): GroupRepository['removeMember'] {
  return async (groupId, personId, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE memberships SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ?',
      )
      .bind(stamp.at, stamp.by, groupId, personId)
      .run();
  };
}

function renameGroup(database: Database): GroupRepository['rename'] {
  return async (groupId, name, stamp): Promise<void> => {
    await database
      .prepare('UPDATE purchase_groups SET name = ?, updated_at = ?, updated_by = ? WHERE id = ?')
      .bind(name, stamp.at, stamp.by, groupId)
      .run();
  };
}

function groupRules(database: Database): GroupRepository['rules'] {
  return async (groupId): Promise<ReadonlyArray<GroupRule>> => {
    const { results } = await database
      .prepare('SELECT subject, rule FROM decision_rules WHERE group_id = ? ORDER BY subject')
      .bind(groupId)
      .all();
    return results.map((row) => ({
      rule: enumColumn(Object.values(DecisionRule), row, 'rule'),
      subject: enumColumn(Object.values(DecisionSubject), row, 'subject'),
    }));
  };
}

function saveAssumptions(database: Database): GroupRepository['saveAssumptions'] {
  return async (groupId, assumptions, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE purchase_groups SET assumptions = ?, updated_at = ?, updated_by = ? WHERE id = ?',
      )
      .bind(JSON.stringify(assumptions), stamp.at, stamp.by, groupId)
      .run();
  };
}

function saveRule(database: Database): GroupRepository['saveRule'] {
  return async (groupId, rule, stamp): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO decision_rules (group_id, subject, rule, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (group_id, subject) DO UPDATE SET rule = excluded.rule, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
      )
      .bind(groupId, rule.subject, rule.rule, stamp.at, stamp.by, stamp.at, stamp.by)
      .run();
  };
}

function saveSearch(database: Database): GroupRepository['saveSearch'] {
  return async (groupId, search, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE purchase_groups SET saved_search = ?, updated_at = ?, updated_by = ? WHERE id = ?',
      )
      .bind(JSON.stringify(search), stamp.at, stamp.by, groupId)
      .run();
  };
}

function setRole(database: Database): GroupRepository['setRole'] {
  return async (groupId, personId, role, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE memberships SET role = ?, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ? AND is_deleted = 0',
      )
      .bind(role, stamp.at, stamp.by, groupId, personId)
      .run();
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
  return { ...personFrom(row), role: enumColumn(Object.values(GroupRole), row, 'role') };
}
