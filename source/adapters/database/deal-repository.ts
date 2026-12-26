import type { Database, Row } from '#source/adapters/database/database';
import type { DealRepository } from '#source/application/ports';
import type { DealMember } from '#source/application/stored-records';
import {
  enumColumn,
  GROUP_OPPORTUNITIES,
  groupedBy,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { MemberRole } from '#source/domain/group';

export function dealRepository(database: Database): DealRepository {
  return {
    members: async (opportunityId): Promise<ReadonlyArray<DealMember>> => {
      const { results } = await database
        .prepare(
          'SELECT deal_members.*, people.display_name FROM deal_members JOIN people ON people.id = deal_members.person_id WHERE deal_members.opportunity_id = ? AND deal_members.is_deleted = 0 ORDER BY deal_members.join_order',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => memberFrom(row));
    },
    membersForGroup: async (groupId): Promise<ReadonlyMap<string, ReadonlyArray<DealMember>>> => {
      const { results } = await database
        .prepare(
          `SELECT deal_members.*, people.display_name FROM deal_members JOIN people ON people.id = deal_members.person_id WHERE deal_members.opportunity_id IN (${GROUP_OPPORTUNITIES}) AND deal_members.is_deleted = 0 ORDER BY deal_members.join_order`,
        )
        .bind(groupId)
        .all();
      return groupedBy(results, 'opportunity_id', (row) => memberFrom(row));
    },
    save: async (opportunityId, members, stamp): Promise<void> => {
      await database.batch(
        members.map((member) =>
          database
            .prepare(
              'INSERT INTO deal_members (opportunity_id, person_id, role, maximum_contribution_cents, typed_share_basis_points, join_order, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id, person_id) DO UPDATE SET role = excluded.role, maximum_contribution_cents = excluded.maximum_contribution_cents, typed_share_basis_points = excluded.typed_share_basis_points, join_order = CASE WHEN deal_members.is_deleted = 1 THEN excluded.join_order ELSE deal_members.join_order END, is_deleted = 0, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
            )
            .bind(
              opportunityId,
              member.personId,
              member.role,
              member.maximumContributionInCents,
              member.typedShareInBasisPoints,
              member.joinOrder,
              stamp.at,
              stamp.by,
              stamp.at,
              stamp.by,
            ),
        ),
      );
    },
  };
}

function memberFrom(row: Row): DealMember {
  return {
    displayName: textColumn(row, 'display_name'),
    joinOrder: integerColumn(row, 'join_order'),
    maximumContributionInCents: nullableIntegerColumn(row, 'maximum_contribution_cents'),
    personId: textColumn(row, 'person_id'),
    role: enumColumn(Object.values(MemberRole), row, 'role'),
    typedShareInBasisPoints: nullableIntegerColumn(row, 'typed_share_basis_points'),
  };
}
