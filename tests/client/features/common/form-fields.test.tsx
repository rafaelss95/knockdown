import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FormFields } from '#source/client/features/common/form-fields';
import { formRequest } from '#source/client/forms';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { MAXIMUM_GROUP_NAME_LENGTH } from '#source/domain/group';
import { markupProblems } from '#tests/client/clean-markup';
import { typeInto } from '#tests/client/controls';
import { EXAMPLE_GROUP_NAME } from '#tests/support/fake';

const EMAIL_LABEL = 'E-mail de exemplo';
const MEMBER_EMAIL = 'pessoa@exemplo.test';
const NAME_HINT = 'Dica de exemplo';
const NAME_LABEL = 'Nome de exemplo';

test('draws each field of a form by its kind, with the limits the API checks', () => {
  render(
    <form>
      <FormFields
        defaultValues={{ name: EXAMPLE_GROUP_NAME }}
        form={groupNameForm}
        texts={{ name: { hint: NAME_HINT, label: NAME_LABEL } }}
      />
      <FormFields form={memberForm} texts={{ email: { label: EMAIL_LABEL } }} />
    </form>,
  );
  const name = screen.getByLabelText(NAME_LABEL);
  expect(name).toHaveAttribute('type', 'text');
  expect(name).toHaveValue(EXAMPLE_GROUP_NAME);
  expect(name).toBeRequired();
  expect(name).toHaveAccessibleDescription(NAME_HINT);
  typeInto(name, 'x'.repeat(MAXIMUM_GROUP_NAME_LENGTH + 1));
  expect(name).toHaveValue('x'.repeat(MAXIMUM_GROUP_NAME_LENGTH));
  expect(screen.getByLabelText(EMAIL_LABEL)).toHaveAttribute('type', 'email');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('reads the request of a form from the submitted fields', () => {
  const form = new FormData();
  form.set('email', MEMBER_EMAIL);
  form.set('name', EXAMPLE_GROUP_NAME);
  expect(formRequest(form, memberForm)).toStrictEqual({ email: MEMBER_EMAIL });
  expect(formRequest(form, groupNameForm)).toStrictEqual({ name: EXAMPLE_GROUP_NAME });
  expect(formRequest(new FormData(), groupNameForm)).toStrictEqual({ name: '' });
});
