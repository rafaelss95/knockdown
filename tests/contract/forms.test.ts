import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { bodyFields, bodyOf } from '#source/contract/request-body';
import { parseMemberRequest, parseNewGroupRequest } from '#source/contract/requests';
import { GroupSettingsProblem, maximumGroupNameLength } from '#source/domain/group';

test('reads every field of a form from the body, trimmed', () => {
  expect(bodyFields(bodyOf({ name: '  Grupo Exemplo  ' }), groupNameForm)).toEqual({
    name: 'Grupo Exemplo',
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
  expect(problemsOf(() => parseMemberRequest({}))).toEqual([memberForm.email.problem]);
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
