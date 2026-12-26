import type { InferOutput } from 'valibot';
import { enum_, number, object, string } from 'valibot';
import type { Invitation, Ports } from '#source/application/ports';
import type { Person, PurchaseGroup } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireAdmin } from '#source/application/access';
import { auditStamp, groupActivity } from '#source/application/audit';
import { checkedEmail } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { GroupRole } from '#source/domain/group';
import {
  InvitationDeliveryStatus,
  InvitationProblem,
  InvitationResponseStatus,
  isPending,
} from '#source/domain/invitation';

export async function inviteMember(
  ports: Ports,
  actor: Person,
  groupId: string,
  email: string,
): Promise<Invitation> {
  const group = await requireAdmin(ports, actor.id, groupId);
  const invited = checkedEmail(email);
  const members = await ports.groups.members(group.id);
  if (members.some((member) => member.email === invited)) {
    throw new ValidationError([InvitationProblem.ALREADY_MEMBER]);
  }
  const pending = await ports.invitations.pendingForGroup(group.id);
  if (pending.some((invitation) => invitation.email === invited)) {
    throw new ValidationError([InvitationProblem.ALREADY_INVITED]);
  }
  const delivery = await ports.notifier.sendInvitation({
    groupName: group.name,
    inviterName: actor.displayName,
    recipient: invited,
  });
  const invitation = {
    createdAt: ports.clock(),
    delivery,
    email: invited,
    groupId: group.id,
    id: ports.identifiers(),
    invitedBy: actor.id,
    responseStatus: InvitationResponseStatus.PENDING,
  };
  await ports.invitations.add(invitation);
  await ports.activities.add(
    groupActivity(actor, group.id, {
      createdAt: invitation.createdAt,
      entries: { part: SettingsPart.INVITATION, person: invited },
      kind: ActivityKind.SETTINGS_CHANGED,
    }),
  );
  return invitation;
}

export async function cancelInvitation(
  ports: Ports,
  actor: Person,
  groupId: string,
  invitationId: string,
): Promise<void> {
  const { invitation } = await pendingInvitation(ports, actor, groupId, invitationId);
  await ports.invitations.answer(
    invitation.id,
    InvitationResponseStatus.CANCELED,
    auditStamp(ports, actor),
  );
}

export async function resendInvitation(
  ports: Ports,
  actor: Person,
  groupId: string,
  invitationId: string,
): Promise<void> {
  const { group, invitation } = await pendingInvitation(ports, actor, groupId, invitationId);
  const delivery = await ports.notifier.sendInvitation({
    groupName: group.name,
    inviterName: actor.displayName,
    recipient: invitation.email,
  });
  await ports.invitations.markDelivery(invitation.id, delivery, auditStamp(ports, actor));
}

async function pendingInvitation(
  ports: Ports,
  actor: Person,
  groupId: string,
  invitationId: string,
): Promise<GroupInvitation> {
  const group = await requireAdmin(ports, actor.id, groupId);
  const invitation = await ports.invitations.find(invitationId);
  if (invitation?.groupId !== group.id) {
    throw new AbsentResourceError(`invitation ${invitationId}`);
  }
  if (!isPending(invitation.responseStatus)) {
    throw new ValidationError([InvitationProblem.ANSWERED]);
  }
  return { group, invitation };
}

export async function groupInvitations(
  ports: Ports,
  groupId: string,
): Promise<ReadonlyArray<PendingInvitation>> {
  const pending = await ports.invitations.pendingForGroup(groupId);
  return pending.map((invitation) => ({
    createdAt: invitation.createdAt,
    delivery: invitation.delivery,
    email: invitation.email,
    id: invitation.id,
  }));
}

export async function myInvitations(
  ports: Ports,
  actor: Person,
): Promise<ReadonlyArray<ReceivedInvitation>> {
  const received: ReceivedInvitation[] = [];
  for (const invitation of await ports.invitations.pendingForEmail(actor.email)) {
    const group = await ports.groups.find(invitation.groupId);
    if (group == null) {
      continue;
    }
    const members = await ports.groups.members(group.id);
    const inviter = await ports.people.find(invitation.invitedBy);
    received.push({
      createdAt: invitation.createdAt,
      groupName: group.name,
      id: invitation.id,
      inviterName: inviter?.displayName ?? '',
      memberCount: members.length,
    });
  }
  return received;
}

export async function acceptInvitation(
  ports: Ports,
  actor: Person,
  invitationId: string,
): Promise<AcceptedInvitation> {
  const invitation = await ownInvitation(ports, actor, invitationId);
  const group = await ports.groups.find(invitation.groupId);
  if (group == null) {
    throw new AbsentResourceError(`group ${invitation.groupId}`);
  }
  const now = ports.clock();
  const members = await ports.groups.members(group.id);
  if (!members.some((member) => member.id === actor.id)) {
    await ports.groups.addMember(group.id, actor.id, GroupRole.PARTNER, { at: now, by: actor.id });
  }
  await ports.invitations.answer(invitation.id, InvitationResponseStatus.ACCEPTED, {
    at: now,
    by: actor.id,
  });
  await ports.activities.add(
    groupActivity(actor, group.id, {
      createdAt: now,
      entries: { part: SettingsPart.MEMBER, person: actor.displayName },
      kind: ActivityKind.SETTINGS_CHANGED,
    }),
  );
  return { groupId: group.id, groupName: group.name };
}

export async function declineInvitation(
  ports: Ports,
  actor: Person,
  invitationId: string,
): Promise<void> {
  const invitation = await ownInvitation(ports, actor, invitationId);
  await ports.invitations.answer(
    invitation.id,
    InvitationResponseStatus.DECLINED,
    auditStamp(ports, actor),
  );
}

async function ownInvitation(
  ports: Ports,
  actor: Person,
  invitationId: string,
): Promise<Invitation> {
  const invitation = await ports.invitations.find(invitationId);
  if (invitation?.email !== actor.email) {
    throw new AbsentResourceError(`invitation ${invitationId}`);
  }
  if (!isPending(invitation.responseStatus)) {
    throw new ValidationError([InvitationProblem.ANSWERED]);
  }
  return invitation;
}

export const acceptedInvitationSchema = object({ groupId: string(), groupName: string() });
export const pendingInvitationSchema = object({
  createdAt: string(),
  delivery: enum_(InvitationDeliveryStatus),
  email: string(),
  id: string(),
});
export const receivedInvitationSchema = object({
  createdAt: string(),
  groupName: string(),
  id: string(),
  inviterName: string(),
  memberCount: number(),
});

type GroupInvitation = { group: PurchaseGroup; invitation: Invitation };

export type AcceptedInvitation = InferOutput<typeof acceptedInvitationSchema>;

export type PendingInvitation = InferOutput<typeof pendingInvitationSchema>;

export type ReceivedInvitation = InferOutput<typeof receivedInvitationSchema>;
