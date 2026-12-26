import type { Database, Row } from '#source/adapters/database/database';
import type { Invitation, InvitationRepository } from '#source/application/ports';
import { enumColumn, textColumn } from '#source/adapters/database/rows';
import { InvitationDeliveryStatus, InvitationResponseStatus } from '#source/domain/invitation';

export function invitationRepository(database: Database): InvitationRepository {
  return {
    add: addInvitation(database),
    answer: answerInvitation(database),
    find: findInvitation(database),
    markDelivery: markDelivery(database),
    pendingForEmail: pendingForEmail(database),
    pendingForGroup: pendingForGroup(database),
  };
}

function addInvitation(database: Database): InvitationRepository['add'] {
  return async (invitation): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO invitations (id, group_id, email, response_status, delivery, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        invitation.id,
        invitation.groupId,
        invitation.email,
        invitation.responseStatus,
        invitation.delivery,
        invitation.createdAt,
        invitation.invitedBy,
        invitation.createdAt,
        invitation.invitedBy,
      )
      .run();
  };
}

function answerInvitation(database: Database): InvitationRepository['answer'] {
  return async (invitationId, responseStatus, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE invitations SET response_status = ?, answered_at = ?, updated_at = ?, updated_by = ? WHERE id = ?',
      )
      .bind(responseStatus, stamp.at, stamp.at, stamp.by, invitationId)
      .run();
  };
}

function findInvitation(database: Database): InvitationRepository['find'] {
  return async (invitationId): Promise<Invitation | null> => {
    const row = await database
      .prepare('SELECT * FROM invitations WHERE id = ?')
      .bind(invitationId)
      .first();
    return row == null ? null : invitationFrom(row);
  };
}

function markDelivery(database: Database): InvitationRepository['markDelivery'] {
  return async (invitationId, delivery, stamp): Promise<void> => {
    await database
      .prepare('UPDATE invitations SET delivery = ?, updated_at = ?, updated_by = ? WHERE id = ?')
      .bind(delivery, stamp.at, stamp.by, invitationId)
      .run();
  };
}

function pendingForEmail(database: Database): InvitationRepository['pendingForEmail'] {
  return async (email): Promise<ReadonlyArray<Invitation>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM invitations WHERE email = ? AND response_status = ? ORDER BY created_at, id',
      )
      .bind(email, InvitationResponseStatus.PENDING)
      .all();
    return results.map((row) => invitationFrom(row));
  };
}

function pendingForGroup(database: Database): InvitationRepository['pendingForGroup'] {
  return async (groupId): Promise<ReadonlyArray<Invitation>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM invitations WHERE group_id = ? AND response_status = ? ORDER BY created_at, id',
      )
      .bind(groupId, InvitationResponseStatus.PENDING)
      .all();
    return results.map((row) => invitationFrom(row));
  };
}

function invitationFrom(row: Row): Invitation {
  return {
    createdAt: textColumn(row, 'created_at'),
    delivery: enumColumn(Object.values(InvitationDeliveryStatus), row, 'delivery'),
    email: textColumn(row, 'email'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    invitedBy: textColumn(row, 'created_by'),
    responseStatus: enumColumn(Object.values(InvitationResponseStatus), row, 'response_status'),
  };
}
