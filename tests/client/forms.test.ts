import { expect, test } from 'vitest';
import { formText, submittedForm } from '#source/client/forms';
import { SAMPLE_GROUP_NAME } from '#tests/support/fake';

test('reads the text fields of the submitted form and nothing else', () => {
  const form = document.createElement('form');
  const name = document.createElement('input');
  name.name = 'name';
  name.value = SAMPLE_GROUP_NAME;
  const file = document.createElement('input');
  file.name = 'file';
  file.type = 'file';
  form.append(name, file);
  let fields = new FormData();
  form.addEventListener('submit', (event) => {
    fields = submittedForm(event);
  });
  const submit = new SubmitEvent('submit', { cancelable: true });
  form.dispatchEvent(submit);
  expect(submit.defaultPrevented).toBe(true);
  expect(formText(fields, 'name')).toBe(SAMPLE_GROUP_NAME);
  expect(formText(fields, 'missing')).toBe('');
  expect(formText(fields, 'file')).toBe('');
  const bareSubmit = new SubmitEvent('submit');
  expect(formText(submittedForm(bareSubmit), 'name')).toBe('');
});
