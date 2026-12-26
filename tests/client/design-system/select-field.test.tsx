import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { designText } from '#source/client/design-system/design-text';
import { SelectField } from '#source/client/design-system/select-field';
import { fakeLabel } from '#tests/support/fake';
import { required } from '#tests/support/required';

const LOCK_REASON = fakeLabel();
const STATE_HINT = fakeLabel();
const STATE_LABEL = fakeLabel();
const STATE_NAME = fakeLabel();
const CITY_LABEL = fakeLabel();

test('locks a select and shows its reason in place of the hint', () => {
  const { container } = render(
    <form>
      <SelectField
        disabledReason={LOCK_REASON}
        hint={STATE_HINT}
        label={STATE_LABEL}
        name="state"
        options={[{ label: STATE_NAME, value: 'TO' }]}
        value="TO"
      />
      <SelectField label={CITY_LABEL} options={[]} />
    </form>,
  );
  expect(screen.getByLabelText(STATE_LABEL)).toHaveTextContent(STATE_NAME);
  expect(screen.getByText(LOCK_REASON)).toHaveClass('field-hint');
  expect(screen.queryByText(STATE_HINT)).toBeNull();
  expect(screen.getByText(designText().chooseOption)).toBeInTheDocument();
  const form = required(container.querySelector('form'));
  expect(new FormData(form).get('state')).toBe('TO');
});
