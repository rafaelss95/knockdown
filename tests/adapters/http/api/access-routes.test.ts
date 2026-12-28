import { expect, test } from 'vitest';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { personIdOf } from '#source/application/live';
import { groupsViewSchema } from '#source/contract/api';
import { ApiProblem } from '#source/contract/api-problem';
import { apiClient, jsonOf } from '#tests/support/api-client';
import { restrictedPorts } from '#tests/support/ports';

const ADMINISTRATOR_EMAIL = 'owner@example.test';
const FRIEND_EMAIL = 'friend@example.test';

test('refuses a signed-in person outside the list, records nothing about them, and lets them in once added', async () => {
  const ports = restrictedPorts([ADMINISTRATOR_EMAIL]);
  const administrator = apiClient(ports, ADMINISTRATOR_EMAIL);
  const friend = apiClient(ports, FRIEND_EMAIL);
  const refused = await friend.get('/api/groups');
  expect(refused.status).toBe(HttpResponseStatus.FORBIDDEN);
  await expect(refused.json()).resolves.toStrictEqual({ problems: [ApiProblem.ACCESS_REFUSED] });
  await expect(ports.people.findByEmail(FRIEND_EMAIL)).resolves.toBeNull();
  await administrator.post('/api/access-emails', { email: FRIEND_EMAIL });
  await expect(jsonOf(groupsViewSchema, friend.get('/api/groups'))).resolves.toMatchObject({
    canManageAccess: false,
  });
  const person = await ports.people.findByEmail(FRIEND_EMAIL);
  await expect(personIdOf(ports, FRIEND_EMAIL)).resolves.toBe(person?.id);
  await administrator.post('/api/access-emails/remove', { email: FRIEND_EMAIL });
  const blocked = await friend.get('/api/groups');
  expect(blocked.status).toBe(HttpResponseStatus.FORBIDDEN);
  await expect(personIdOf(ports, FRIEND_EMAIL)).resolves.toBeNull();
});

test('answers not found on the access list to a person who does not manage it', async () => {
  const ports = restrictedPorts([ADMINISTRATOR_EMAIL]);
  await apiClient(ports, ADMINISTRATOR_EMAIL).post('/api/access-emails', { email: FRIEND_EMAIL });
  const friend = apiClient(ports, FRIEND_EMAIL);
  const answers = [
    await friend.get('/api/access-emails'),
    await friend.post('/api/access-emails', { email: 'other@example.test' }),
    await friend.post('/api/access-emails/remove', { email: FRIEND_EMAIL }),
  ];
  expect(answers.map((answer) => answer.status)).toStrictEqual([
    HttpResponseStatus.MISSING,
    HttpResponseStatus.MISSING,
    HttpResponseStatus.MISSING,
  ]);
});
