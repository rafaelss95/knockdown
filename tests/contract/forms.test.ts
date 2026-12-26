import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { FieldKind, formFields, groupNameForm, memberForm } from '#source/contract/forms';
import { parseMemberRequest, parseNewGroupRequest } from '#source/contract/requests';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { GroupSettingsProblem, maximumGroupNameLength } from '#source/domain/group';
import { exampleGroupName } from '#tests/support/fake';

const EMAIL_PROBLEM = 'email';

test('reads every field of a form from the body, trimmed', () => {
  expect(parseNewGroupRequest({ extra: true, name: `  ${exampleGroupName}  ` })).toStrictEqual({
    name: exampleGroupName,
  });
  expect(parseMemberRequest({ email: ' pessoa@exemplo.test ' })).toStrictEqual({
    email: 'pessoa@exemplo.test',
  });
});

test('answers the problem of each field the body leaves empty or too long', () => {
  const nameError = new ValidationError([GroupSettingsProblem.NAME]);
  const emailError = new ValidationError([EMAIL_PROBLEM]);
  expect(() => parseNewGroupRequest({ name: '   ' })).toThrow(nameError);
  expect(() => parseNewGroupRequest({ name: 'x'.repeat(maximumGroupNameLength + 1) })).toThrow(
    nameError,
  );
  expect(parseNewGroupRequest({ name: 'x'.repeat(maximumGroupNameLength) }).name).toHaveLength(
    maximumGroupNameLength,
  );
  expect(() => parseMemberRequest({})).toThrow(emailError);
  expect(() => parseMemberRequest({ email: 'sem arroba' })).toThrow(emailError);
});

test('describes each field of a form for the screens to draw', () => {
  expect(formFields(groupNameForm)).toStrictEqual([
    { isRequired: true, kind: FieldKind.TEXT, maximumLength: maximumGroupNameLength, name: 'name' },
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
