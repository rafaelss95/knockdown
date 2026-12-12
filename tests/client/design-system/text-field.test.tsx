import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TextField } from '#source/client/design-system/text-field';
import { markupProblems } from '#tests/client/clean-markup';
import { shownTooltip } from '#tests/client/controls';
import { fakeLabel, sampleCity, sampleStreetAddress } from '#tests/support/fake';

const FIELD_LENGTH = 60;
const EXAMPLE_LABEL = fakeLabel();
const STREET_VALUE = sampleStreetAddress;
const STREET_HINT = fakeLabel();
const LOCK_REASON = fakeLabel();
const NAME_LABEL = fakeLabel();
const STREET_LABEL = fakeLabel();
const NEIGHBORHOOD_LABEL = fakeLabel();
const CITY_LABEL = fakeLabel();

test('takes plain text', () => {
  render(<TextField label={NAME_LABEL} maximumLength={FIELD_LENGTH} name="name" />);
  expect(screen.getByLabelText(NAME_LABEL)).toHaveAttribute('type', 'text');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('locks a field with its reason as the hint and the tooltip and still sends its value', async () => {
  const { container } = render(
    <form>
      <TextField
        disabledReason={LOCK_REASON}
        hint={STREET_HINT}
        label={STREET_LABEL}
        maximumLength={FIELD_LENGTH}
        name="address"
        value={STREET_VALUE}
      />
      <TextField
        disabledReason={LOCK_REASON}
        label={NEIGHBORHOOD_LABEL}
        maximumLength={FIELD_LENGTH}
        name="neighborhood"
      />
      <TextField
        defaultValue={sampleCity}
        disabledReason={LOCK_REASON}
        label={CITY_LABEL}
        maximumLength={FIELD_LENGTH}
        name="city"
      />
      <TextField isExample label={EXAMPLE_LABEL} maximumLength={FIELD_LENGTH} name="example" />
    </form>,
  );
  expect(screen.getByLabelText(STREET_LABEL)).toBeDisabled();
  expect(screen.getByLabelText(STREET_LABEL)).toHaveAccessibleDescription(LOCK_REASON);
  expect(screen.queryByText(STREET_HINT)).toBeNull();
  expect(screen.getByLabelText(EXAMPLE_LABEL)).toBeDisabled();
  const form = container.querySelector('form') ?? document.createElement('form');
  const sent = new FormData(form);
  expect(sent.get('address')).toBe(STREET_VALUE);
  expect(sent.get('neighborhood')).toBe('');
  expect(sent.get('city')).toBe(sampleCity);
  const street = screen.getByLabelText(STREET_LABEL);
  await shownTooltip(street.closest('.disabled-control') ?? street, LOCK_REASON);
});
