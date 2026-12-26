import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import {
  acceptInvitation,
  cancelInvitation,
  declineInvitation,
  groupInvitations,
  inviteMember,
  myInvitations,
  resendInvitation,
} from '#source/application/invitations';
import { groupsOf, signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group';
import { InvitationDeliveryStatus, InvitationProblem } from '#source/domain/invitation';
import { partnerGroup } from '#tests/support/lot-setup';

const MEMBER_COUNT = 2;

test('invites by e-mail, lists the invitation for the person, and lets the person join', async () => {
  const { group, owner, ports } = await partnerGroup();
  const invitation = await inviteMember(ports, owner, group.id, ' Claudio@Example.test ');
  expect(invitation.email).toBe('claudio@example.test');
  await expect(groupInvitations(ports, group.id)).resolves.toStrictEqual([
    {
      createdAt: invitation.createdAt,
      delivery: InvitationDeliveryStatus.UNSENT,
      email: 'claudio@example.test',
      id: invitation.id,
    },
  ]);
  const claudio = await signIn(ports, 'claudio@example.test');
  await expect(myInvitations(ports, claudio)).resolves.toStrictEqual([
    {
      createdAt: invitation.createdAt,
      groupName: group.name,
      id: invitation.id,
      inviterName: 'owner',
      memberCount: MEMBER_COUNT,
    },
  ]);
  await expect(acceptInvitation(ports, claudio, invitation.id)).resolves.toStrictEqual({
    groupId: group.id,
    groupName: group.name,
  });
  const members = await ports.groups.members(group.id);
  expect(members.at(-1)).toMatchObject({ email: 'claudio@example.test', role: GroupRole.PARTNER });
  await expect(groupsOf(ports, claudio)).resolves.toHaveLength(1);
  await expect(myInvitations(ports, claudio)).resolves.toStrictEqual([]);
  await expect(groupInvitations(ports, group.id)).resolves.toStrictEqual([]);
  await expect(acceptInvitation(ports, claudio, invitation.id)).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
});

test('refuses a repeated invitation, a member, a bad e-mail, and a partner who invites', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  await inviteMember(ports, owner, group.id, 'ana@example.test');
  await expect(inviteMember(ports, owner, group.id, 'ANA@example.test')).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ALREADY_INVITED]),
  );
  await expect(inviteMember(ports, owner, group.id, 'partner@example.test')).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ALREADY_MEMBER]),
  );
  await expect(inviteMember(ports, owner, group.id, 'nobody')).rejects.toStrictEqual(
    new ValidationError(['email']),
  );
  await expect(inviteMember(ports, partner, group.id, 'bia@example.test')).rejects.toStrictEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
});

test('lets the person decline and the admin cancel, and hides invitations of others', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  const declined = await inviteMember(ports, owner, group.id, 'ana@example.test');
  const ana = await signIn(ports, 'ana@example.test');
  await expect(acceptInvitation(ports, partner, declined.id)).rejects.toThrow(AbsentResourceError);
  await declineInvitation(ports, ana, declined.id);
  await expect(myInvitations(ports, ana)).resolves.toStrictEqual([]);
  await expect(groupsOf(ports, ana)).resolves.toStrictEqual([]);
  await expect(cancelInvitation(ports, owner, group.id, declined.id)).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
  const again = await inviteMember(ports, owner, group.id, 'ana@example.test');
  await expect(cancelInvitation(ports, partner, group.id, again.id)).rejects.toStrictEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  await cancelInvitation(ports, owner, group.id, again.id);
  await expect(myInvitations(ports, ana)).resolves.toStrictEqual([]);
  await expect(declineInvitation(ports, ana, again.id)).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
  await expect(cancelInvitation(ports, owner, group.id, 'unknown')).rejects.toThrow(
    AbsentResourceError,
  );
});

function bounce(): Promise<InvitationDeliveryStatus> {
  return Promise.resolve(InvitationDeliveryStatus.FAILED);
}

function deliver(): Promise<InvitationDeliveryStatus> {
  return Promise.resolve(InvitationDeliveryStatus.DELIVERED);
}

test('keeps whether the invitation e-mail went out and lets an admin send it again', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  const refused = { ...ports, notifier: { ...ports.notifier, sendInvitation: bounce } };
  const invitation = await inviteMember(refused, owner, group.id, 'ana@example.test');
  expect(invitation.delivery).toBe(InvitationDeliveryStatus.FAILED);
  await expect(groupInvitations(ports, group.id)).resolves.toMatchObject([
    { delivery: InvitationDeliveryStatus.FAILED, email: 'ana@example.test' },
  ]);
  const delivered = { ...ports, notifier: { ...ports.notifier, sendInvitation: deliver } };
  await expect(resendInvitation(delivered, partner, group.id, invitation.id)).rejects.toStrictEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  await resendInvitation(delivered, owner, group.id, invitation.id);
  await expect(groupInvitations(ports, group.id)).resolves.toMatchObject([
    { delivery: InvitationDeliveryStatus.DELIVERED },
  ]);
  await cancelInvitation(ports, owner, group.id, invitation.id);
  await expect(resendInvitation(delivered, owner, group.id, invitation.id)).rejects.toStrictEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
  await expect(resendInvitation(delivered, owner, group.id, 'unknown')).rejects.toThrow(
    AbsentResourceError,
  );
  const silent = await inviteMember(ports, owner, group.id, 'bia@example.test');
  expect(silent.delivery).toBe(InvitationDeliveryStatus.UNSENT);
});
