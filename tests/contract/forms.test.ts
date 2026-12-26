import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { FieldKind, formFields, groupNameForm, memberForm } from '#source/contract/forms';
import { parseMemberRequest, parseNewGroupRequest } from '#source/contract/requests';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { GroupSettingsProblem, MAXIMUM_GROUP_NAME_LENGTH } from '#source/domain/group';
import { EXAMPLE_GROUP_NAME } from '#tests/support/fake';

const EMAIL_PROBLEM = 'email';

test('reads every field of a form from the body, trimmed', () => {
  expect(parseNewGroupRequest({ extra: true, name: `  ${EXAMPLE_GROUP_NAME}  ` })).toStrictEqual({
    name: EXAMPLE_GROUP_NAME,
  });
  expect(parseMemberRequest({ email: ' pessoa@exemplo.test ' })).toStrictEqual({
    email: 'pessoa@exemplo.test',
  });
});

test('answers the problem of each field the body leaves empty or too long', () => {
  const nameError = new ValidationError([GroupSettingsProblem.NAME]);
  const emailError = new ValidationError([EMAIL_PROBLEM]);
  expect(() => parseNewGroupRequest({ name: '   ' })).toThrow(nameError);
  expect(() => parseNewGroupRequest({ name: 'x'.repeat(MAXIMUM_GROUP_NAME_LENGTH + 1) })).toThrow(
    nameError,
  );
  expect(parseNewGroupRequest({ name: 'x'.repeat(MAXIMUM_GROUP_NAME_LENGTH) }).name).toHaveLength(
    MAXIMUM_GROUP_NAME_LENGTH,
  );
  expect(() => parseMemberRequest({})).toThrow(emailError);
  expect(() => parseMemberRequest({ email: 'sem arroba' })).toThrow(emailError);
});

test('describes each field of a form for the screens to draw', () => {
  expect(formFields(groupNameForm)).toStrictEqual([
    {
      isRequired: true,
      kind: FieldKind.TEXT,
      maximumLength: MAXIMUM_GROUP_NAME_LENGTH,
      name: 'name',
    },
  ]);
  expect(formFields(memberForm)).toStrictEqual([
    {
      isRequired: true,
      kind: FieldKind.EMAIL,
      maximumLength: textLimits[TextKind.EMAIL].maximumLength,
      name: 'email',
    },
  ]);
});
