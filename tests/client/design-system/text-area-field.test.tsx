import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { shownTooltip } from '#tests/client/controls';
import { fakeDescription, fakeLabel } from '#tests/support/fake';
import { required } from '#tests/support/required';

const FIELD_LENGTH = 60;
const NOTES_HINT = fakeLabel();
const DESCRIPTION = fakeDescription();
const LOCK_REASON = fakeLabel();
const NOTES_LABEL = fakeLabel();
const DESCRIPTION_LABEL = fakeLabel();

test('takes several lines with its hint', () => {
  render(
    <TextAreaField
      hint={NOTES_HINT}
      label={NOTES_LABEL}
      maximumLength={FIELD_LENGTH}
      name="notes"
    />,
  );
  expect(screen.getByLabelText(NOTES_LABEL)).toBeEnabled();
  expect(screen.getByText(NOTES_HINT)).toHaveClass('field-hint');
});

test('locks a text area with its reason as the hint and the tooltip and still sends its value', async () => {
  const { container } = render(
    <form>
      <TextAreaField
        defaultValue={DESCRIPTION}
        disabledReason={LOCK_REASON}
        hint={NOTES_HINT}
        label={DESCRIPTION_LABEL}
        maximumLength={FIELD_LENGTH}
        name="description"
      />
    </form>,
  );
  const area = screen.getByLabelText(DESCRIPTION_LABEL);
  expect(area).toBeDisabled();
  expect(area.closest('.disabled-control')).not.toBeNull();
  expect(screen.getByText(LOCK_REASON)).toHaveClass('field-hint');
  expect(screen.queryByText(NOTES_HINT)).toBeNull();
  const form = required(container.querySelector('form'));
  expect(new FormData(form).getAll('description')).toStrictEqual([DESCRIPTION]);
  await shownTooltip(required(area.closest('.disabled-control')), LOCK_REASON);
});
