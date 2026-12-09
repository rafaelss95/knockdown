import type { Database, Row } from "#source/adapters/database/database.ts";
import type { DealMember, DealRepository } from "#source/application/ports.ts";
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from "#source/adapters/database/rows.ts";
import { MemberRole } from "#source/domain/group.ts";

export function dealRepository(database: Database): DealRepository {
  return {
    members: async (opportunityId) => {
      const { results } = await database
        .prepare(
          "SELECT deal_members.*, people.display_name FROM deal_members JOIN people ON people.id = deal_members.person_id WHERE deal_members.opportunity_id = ? ORDER BY deal_members.join_order",
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => memberFrom(row));
    },
    membersForGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT deal_members.*, people.display_name FROM deal_members JOIN people ON people.id = deal_members.person_id WHERE deal_members.opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY deal_members.join_order`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => memberFrom(row));
    },
    remove: async (opportunityId, personId) => {
      await database
        .prepare("DELETE FROM deal_members WHERE opportunity_id = ? AND person_id = ?")
        .bind(opportunityId, personId)
        .run();
    },
    save: async (opportunityId, member) => {
      await database
        .prepare(
          "INSERT INTO deal_members (opportunity_id, person_id, role, maximum_contribution_cents, typed_share_basis_points, join_order) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id, person_id) DO UPDATE SET role = excluded.role, maximum_contribution_cents = excluded.maximum_contribution_cents, typed_share_basis_points = excluded.typed_share_basis_points",
        )
        .bind(
          opportunityId,
          member.personId,
          member.role,
          member.maximumContributionInCents,
          member.typedShareInBasisPoints,
          member.joinOrder,
        )
        .run();
    },
  };
}

function memberFrom(row: Row): DealMember {
  return {
    displayName: textColumn(row, "display_name"),
    joinOrder: integerColumn(row, "join_order"),
    maximumContributionInCents: nullableIntegerColumn(row, "maximum_contribution_cents"),
    personId: textColumn(row, "person_id"),
    role: enumMember(Object.values(MemberRole), textColumn(row, "role")),
    typedShareInBasisPoints: nullableIntegerColumn(row, "typed_share_basis_points"),
  };
}
