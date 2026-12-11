import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import {
  acceptInvitation,
  cancelInvitation,
  declineInvitation,
  groupInvitations,
  inviteMember,
  myInvitations,
} from '#source/application/invitations.ts';
import { groupsOf, signIn } from '#source/application/people.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group.ts';
import { InvitationProblem } from '#source/domain/invitation.ts';
import { groupWithPeople, testPorts } from '#tests/support/ports.ts';

const MEMBER_COUNT = 2;

async function setup(): Promise<Awaited<ReturnType<typeof groupWithPeople>> & Ported> {
  const ports = testPorts();
  const setupResult = await groupWithPeople(ports, ['owner@example.test', 'partner@example.test']);
  return { ...setupResult, ports };
}

test('invites by e-mail, lists the invitation for the person, and lets the person join', async () => {
  const { group, people, ports } = await setup();
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the group needs an owner');
  }
  const invitation = await inviteMember(ports, owner, group.id, ' Claudio@Example.test ');
  expect(invitation.email).toBe('claudio@example.test');
  await expect(groupInvitations(ports, group.id)).resolves.toEqual([
    { createdAt: invitation.createdAt, email: 'claudio@example.test', id: invitation.id },
  ]);
  const claudio = await signIn(ports, 'claudio@example.test');
  await expect(myInvitations(ports, claudio)).resolves.toEqual([
    {
      createdAt: invitation.createdAt,
      groupName: group.name,
      id: invitation.id,
      inviterName: 'owner',
      memberCount: MEMBER_COUNT,
    },
  ]);
  await expect(acceptInvitation(ports, claudio, invitation.id)).resolves.toEqual({
    groupId: group.id,
    groupName: group.name,
  });
  const members = await ports.groups.members(group.id);
  expect(members.at(-1)).toMatchObject({ email: 'claudio@example.test', role: GroupRole.PARTNER });
  await expect(groupsOf(ports, claudio)).resolves.toHaveLength(1);
  await expect(myInvitations(ports, claudio)).resolves.toEqual([]);
  await expect(groupInvitations(ports, group.id)).resolves.toEqual([]);
  await expect(acceptInvitation(ports, claudio, invitation.id)).rejects.toEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
});

test('refuses a repeated invitation, a member, a bad e-mail, and a partner who invites', async () => {
  const { group, people, ports } = await setup();
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('the group needs two people');
  }
  await inviteMember(ports, owner, group.id, 'ana@example.test');
  await expect(inviteMember(ports, owner, group.id, 'ANA@example.test')).rejects.toEqual(
    new ValidationError([InvitationProblem.ALREADY_INVITED]),
  );
  await expect(inviteMember(ports, owner, group.id, 'partner@example.test')).rejects.toEqual(
    new ValidationError([InvitationProblem.ALREADY_MEMBER]),
  );
  await expect(inviteMember(ports, owner, group.id, 'nobody')).rejects.toEqual(
    new ValidationError(['email']),
  );
  await expect(inviteMember(ports, partner, group.id, 'bia@example.test')).rejects.toEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
});

test('lets the person decline and the admin cancel, and hides invitations of others', async () => {
  const { group, people, ports } = await setup();
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('the group needs two people');
  }
  const declined = await inviteMember(ports, owner, group.id, 'ana@example.test');
  const ana = await signIn(ports, 'ana@example.test');
  await expect(acceptInvitation(ports, partner, declined.id)).rejects.toThrow(AbsentResourceError);
  await declineInvitation(ports, ana, declined.id);
  await expect(myInvitations(ports, ana)).resolves.toEqual([]);
  await expect(groupsOf(ports, ana)).resolves.toEqual([]);
  await expect(cancelInvitation(ports, owner, group.id, declined.id)).rejects.toEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
  const again = await inviteMember(ports, owner, group.id, 'ana@example.test');
  await expect(cancelInvitation(ports, partner, group.id, again.id)).rejects.toEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  await cancelInvitation(ports, owner, group.id, again.id);
  await expect(myInvitations(ports, ana)).resolves.toEqual([]);
  await expect(declineInvitation(ports, ana, again.id)).rejects.toEqual(
    new ValidationError([InvitationProblem.ANSWERED]),
  );
  await expect(cancelInvitation(ports, owner, group.id, 'unknown')).rejects.toThrow(
    AbsentResourceError,
  );
});

type Ported = {
  ports: ReturnType<typeof testPorts>;
};
