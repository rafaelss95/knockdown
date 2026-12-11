import type { Database, Row } from '#source/adapters/database/database.ts';
import type { Invitation, InvitationRepository } from '#source/application/ports.ts';
import { enumMember, textColumn } from '#source/adapters/database/rows.ts';
import { InvitationStatus } from '#source/domain/invitation.ts';

export function invitationRepository(database: Database): InvitationRepository {
  return {
    add: async (invitation) => {
      await database
        .prepare(
          'INSERT INTO invitations (id, group_id, email, invited_by, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(
          invitation.id,
          invitation.groupId,
          invitation.email,
          invitation.invitedBy,
          invitation.status,
          invitation.createdAt,
        )
        .run();
    },
    answer: async (invitationId, status, answeredAt) => {
      await database
        .prepare('UPDATE invitations SET status = ?, answered_at = ? WHERE id = ?')
        .bind(status, answeredAt, invitationId)
        .run();
    },
    find: async (invitationId) => {
      const row = await database
        .prepare('SELECT * FROM invitations WHERE id = ?')
        .bind(invitationId)
        .first();
      return row == null ? null : invitationFrom(row);
    },
    pendingForEmail: async (email) => {
      const { results } = await database
        .prepare('SELECT * FROM invitations WHERE email = ? AND status = ? ORDER BY created_at, id')
        .bind(email, InvitationStatus.PENDING)
        .all();
      return results.map((row) => invitationFrom(row));
    },
    pendingForGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM invitations WHERE group_id = ? AND status = ? ORDER BY created_at, id',
        )
        .bind(groupId, InvitationStatus.PENDING)
        .all();
      return results.map((row) => invitationFrom(row));
    },
  };
}

function invitationFrom(row: Row): Invitation {
  return {
    createdAt: textColumn(row, 'created_at'),
    email: textColumn(row, 'email'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    invitedBy: textColumn(row, 'invited_by'),
    status: enumMember(Object.values(InvitationStatus), textColumn(row, 'status')),
  };
}
