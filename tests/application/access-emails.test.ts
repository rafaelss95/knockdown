import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import {
  accessEmails,
  allowEmail,
  blockEmail,
  isAllowedIn,
} from '#source/application/access-emails';
import { signIn } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { AccessProblem } from '#source/domain/access';
import { anyText } from '#tests/support/matchers';
import { restrictedPorts } from '#tests/support/ports';

const ADMINISTRATOR_EMAIL = 'owner@example.test';
const FRIEND_EMAIL = 'friend@example.test';

test('lets a person in once an administrator adds the e-mail, in any case, and stops at the removal', async () => {
  const ports = restrictedPorts([ADMINISTRATOR_EMAIL]);
  const administrator = await signIn(ports, ADMINISTRATOR_EMAIL);
  await expect(isAllowedIn(ports, FRIEND_EMAIL)).resolves.toBe(false);
  const { emails } = await allowEmail(ports, administrator, ' Friend@Example.test ');
  expect(emails).toStrictEqual([
    { addedAt: null, addedByName: null, email: ADMINISTRATOR_EMAIL, isAdministrator: true },
    {
      addedAt: anyText(),
      addedByName: administrator.displayName,
      email: FRIEND_EMAIL,
      isAdministrator: false,
    },
  ]);
  await expect(isAllowedIn(ports, 'FRIEND@example.test')).resolves.toBe(true);
  await blockEmail(ports, administrator, FRIEND_EMAIL);
  await expect(isAllowedIn(ports, FRIEND_EMAIL)).resolves.toBe(false);
  await allowEmail(ports, administrator, FRIEND_EMAIL);
  await expect(isAllowedIn(ports, FRIEND_EMAIL)).resolves.toBe(true);
});

test('refuses an e-mail already in the list and the removal of an administrator', async () => {
  const ports = restrictedPorts([ADMINISTRATOR_EMAIL]);
  const administrator = await signIn(ports, ADMINISTRATOR_EMAIL);
  await allowEmail(ports, administrator, FRIEND_EMAIL);
  for (const email of [FRIEND_EMAIL, ADMINISTRATOR_EMAIL]) {
    await expect(allowEmail(ports, administrator, email)).rejects.toStrictEqual(
      new ValidationError([AccessProblem.ALREADY_ALLOWED]),
    );
  }
  await expect(blockEmail(ports, administrator, ADMINISTRATOR_EMAIL)).rejects.toStrictEqual(
    new ValidationError([AccessProblem.ADMINISTRATOR]),
  );
});

test('hides the list from a person who is allowed in but does not manage the access', async () => {
  const ports = restrictedPorts([ADMINISTRATOR_EMAIL]);
  const administrator = await signIn(ports, ADMINISTRATOR_EMAIL);
  await allowEmail(ports, administrator, FRIEND_EMAIL);
  const friend = await signIn(ports, FRIEND_EMAIL);
  await expect(accessEmails(ports, friend)).rejects.toThrow(AbsentResourceError);
  await expect(allowEmail(ports, friend, 'other@example.test')).rejects.toThrow(
    AbsentResourceError,
  );
  await expect(blockEmail(ports, friend, FRIEND_EMAIL)).rejects.toThrow(AbsentResourceError);
});
