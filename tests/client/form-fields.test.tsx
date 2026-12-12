import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FormFields } from '#source/client/features/common/form-fields';
import { formRequest } from '#source/client/forms';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { maximumGroupNameLength } from '#source/domain/group';
import { markupProblems } from '#tests/client/clean-markup';
import { exampleGroupName } from '#tests/support/fake';

const EMAIL_LABEL = 'E-mail de exemplo';
const NAME_LABEL = 'Nome de exemplo';

test('draws each field of a form by its kind, with the limits the API checks', () => {
  render(
    <form>
      <FormFields
        defaultValues={{ name: exampleGroupName }}
        form={groupNameForm}
        texts={{ name: { hint: 'Dica de exemplo', label: NAME_LABEL } }}
      />
      <FormFields form={memberForm} texts={{ email: { label: EMAIL_LABEL } }} />
    </form>,
  );
  const name = screen.getByLabelText(NAME_LABEL);
  expect(name).toHaveAttribute('type', 'text');
  expect(name).toHaveValue(exampleGroupName);
  expect(name).toBeRequired();
  expect(name).toHaveAccessibleDescription('Dica de exemplo');
  fireEvent.input(name, { target: { value: 'x'.repeat(maximumGroupNameLength + 1) } });
  expect(name).toHaveValue('x'.repeat(maximumGroupNameLength));
  expect(screen.getByLabelText(EMAIL_LABEL)).toHaveAttribute('type', 'email');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('reads the request of a form from the submitted fields', () => {
  const form = new FormData();
  form.set('email', 'pessoa@exemplo.test');
  form.set('name', exampleGroupName);
  expect(formRequest(form, memberForm)).toEqual({ email: 'pessoa@exemplo.test' });
  expect(formRequest(form, groupNameForm)).toEqual({ name: exampleGroupName });
  expect(formRequest(new FormData(), groupNameForm)).toEqual({ name: '' });
});
