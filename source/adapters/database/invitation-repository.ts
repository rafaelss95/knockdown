import type { Database, Row } from '#source/adapters/database/database';
import type { Invitation, InvitationRepository } from '#source/application/ports';
import { enumMember, textColumn } from '#source/adapters/database/rows';
import { InvitationDeliveryStatus, InvitationResponseStatus } from '#source/domain/invitation';

export function invitationRepository(database: Database): InvitationRepository {
  return {
    add: async (invitation) => {
      await database
        .prepare(
          'INSERT INTO invitations (id, group_id, email, invited_by, response_status, created_at, delivery) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          invitation.id,
          invitation.groupId,
          invitation.email,
          invitation.invitedBy,
          invitation.responseStatus,
          invitation.createdAt,
          invitation.delivery,
        )
        .run();
    },
    answer: async (invitationId, responseStatus, answeredAt) => {
      await database
        .prepare('UPDATE invitations SET response_status = ?, answered_at = ? WHERE id = ?')
        .bind(responseStatus, answeredAt, invitationId)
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
        .prepare(
          'SELECT * FROM invitations WHERE email = ? AND response_status = ? ORDER BY created_at, id',
        )
        .bind(email, InvitationResponseStatus.PENDING)
        .all();
      return results.map((row) => invitationFrom(row));
    },
    pendingForGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM invitations WHERE group_id = ? AND response_status = ? ORDER BY created_at, id',
        )
        .bind(groupId, InvitationResponseStatus.PENDING)
        .all();
      return results.map((row) => invitationFrom(row));
    },
  };
}

function invitationFrom(row: Row): Invitation {
  return {
    createdAt: textColumn(row, 'created_at'),
    delivery: enumMember(Object.values(InvitationDeliveryStatus), textColumn(row, 'delivery')),
    email: textColumn(row, 'email'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    invitedBy: textColumn(row, 'invited_by'),
    responseStatus: enumMember(
      Object.values(InvitationResponseStatus),
      textColumn(row, 'response_status'),
    ),
  };
}
