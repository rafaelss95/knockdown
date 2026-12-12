import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { FieldKind, formFields, groupNameForm, memberForm } from '#source/contract/forms';
import { fieldsFrom } from '#source/contract/request-fields';
import { parseMemberRequest, parseNewGroupRequest } from '#source/contract/requests';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { GroupSettingsProblem, maximumGroupNameLength } from '#source/domain/group';
import { exampleGroupName } from '#tests/support/fake';

const BODY_PROBLEM = 'request-body';
const EMAIL_PROBLEM = 'email';

test('reads every field of a form from the body, trimmed', () => {
  expect(fieldsFrom(groupNameForm, { extra: true, name: `  ${exampleGroupName}  ` })).toEqual({
    name: exampleGroupName,
  });
  expect(parseMemberRequest({ email: ' pessoa@exemplo.test ' })).toEqual({
    email: 'pessoa@exemplo.test',
  });
});

test('answers the problem of each field the body leaves empty or too long', () => {
  expect(problemsOf(() => parseNewGroupRequest({ name: '   ' }))).toEqual([
    GroupSettingsProblem.NAME,
  ]);
  expect(
    problemsOf(() => parseNewGroupRequest({ name: 'x'.repeat(maximumGroupNameLength + 1) })),
  ).toEqual([GroupSettingsProblem.NAME]);
  expect(parseNewGroupRequest({ name: 'x'.repeat(maximumGroupNameLength) }).name).toHaveLength(
    maximumGroupNameLength,
  );
  expect(problemsOf(() => parseMemberRequest({}))).toEqual([EMAIL_PROBLEM]);
  expect(problemsOf(() => parseMemberRequest({ email: 'sem arroba' }))).toEqual([EMAIL_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest({ name: 7 }))).toEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest(null))).toEqual([BODY_PROBLEM]);
});

test('describes each field of a form for the screens to draw', () => {
  expect(formFields(groupNameForm)).toEqual([
    { isRequired: true, kind: FieldKind.TEXT, maximumLength: maximumGroupNameLength, name: 'name' },
  ]);
  expect(formFields(memberForm)).toEqual([
    {
      isRequired: true,
      kind: FieldKind.EMAIL,
      maximumLength: textLimits[TextKind.EMAIL].maximumLength,
      name: 'email',
    },
  ]);
});

function problemsOf(parse: () => unknown): readonly string[] {
  try {
    parse();
  } catch (error) {
    if (error instanceof ValidationError) {
      return error.problems;
    }
    throw error;
  }
  return [];
}
