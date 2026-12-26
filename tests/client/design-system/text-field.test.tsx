import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TextField } from '#source/client/design-system/text-field';
import { shownTooltip } from '#tests/client/controls';
import { fakeLabel, SAMPLE_CITY, SAMPLE_STREET_ADDRESS } from '#tests/support/fake';
import { required } from '#tests/support/required';

const FIELD_LENGTH = 60;
const STREET_HINT = fakeLabel();
const LOCK_REASON = fakeLabel();
const STREET_LABEL = fakeLabel();
const NEIGHBORHOOD_LABEL = fakeLabel();
const CITY_LABEL = fakeLabel();

test('locks a field with its reason as the hint and the tooltip and still sends its value', async () => {
  const { container } = render(
    <form>
      <TextField
        disabledReason={LOCK_REASON}
        hint={STREET_HINT}
        label={STREET_LABEL}
        maximumLength={FIELD_LENGTH}
        name="address"
        value={SAMPLE_STREET_ADDRESS}
      />
      <TextField
        disabledReason={LOCK_REASON}
        label={NEIGHBORHOOD_LABEL}
        maximumLength={FIELD_LENGTH}
        name="neighborhood"
      />
      <TextField
        defaultValue={SAMPLE_CITY}
        disabledReason={LOCK_REASON}
        label={CITY_LABEL}
        maximumLength={FIELD_LENGTH}
        name="city"
      />
    </form>,
  );
  expect(screen.getByLabelText(STREET_LABEL)).toBeDisabled();
  expect(screen.getByLabelText(STREET_LABEL)).toHaveAccessibleDescription(LOCK_REASON);
  expect(screen.queryByText(STREET_HINT)).toBeNull();
  const form = required(container.querySelector('form'));
  const sent = new FormData(form);
  expect(sent.get('address')).toBe(SAMPLE_STREET_ADDRESS);
  expect(sent.get('neighborhood')).toBe('');
  expect(sent.get('city')).toBe(SAMPLE_CITY);
  const street = screen.getByLabelText(STREET_LABEL);
  await shownTooltip(required(street.closest('.disabled-control')), LOCK_REASON);
});
