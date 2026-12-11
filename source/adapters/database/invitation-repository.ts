import type { Database, Row } from '#source/adapters/database/database.ts';
import type { Invitation, InvitationRepository } from '#source/application/ports.ts';
import { enumMember, textColumn } from '#source/adapters/database/rows.ts';
import { DeliveryStatus, InvitationStatus } from '#source/domain/invitation.ts';

export function invitationRepository(database: Database): InvitationRepository {
  return {
    add: async (invitation) => {
      await database
        .prepare(
          'INSERT INTO invitations (id, group_id, email, invited_by, status, created_at, delivery) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          invitation.id,
          invitation.groupId,
          invitation.email,
          invitation.invitedBy,
          invitation.status,
          invitation.createdAt,
          invitation.delivery,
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
    markDelivery: async (invitationId, delivery) => {
      await database
        .prepare('UPDATE invitations SET delivery = ? WHERE id = ?')
        .bind(delivery, invitationId)
        .run();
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
    delivery: enumMember(Object.values(DeliveryStatus), textColumn(row, 'delivery')),
    email: textColumn(row, 'email'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    invitedBy: textColumn(row, 'invited_by'),
    status: enumMember(Object.values(InvitationStatus), textColumn(row, 'status')),
  };
}
