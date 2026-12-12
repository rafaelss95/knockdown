import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TextAreaField } from '#source/client/design-system/text-area-field';

test('takes several lines with its hint', () => {
  render(<TextAreaField hint="Uma linha por item" label="Observações" name="notes" />);
  expect(screen.getByLabelText('Observações')).toBeEnabled();
  expect(screen.getByText('Uma linha por item')).toHaveClass('field-hint');
});

test('locks a text area with its reason in place of the hint and still sends its value', () => {
  const { container } = render(
    <form>
      <TextAreaField
        defaultValue="Casa com quintal"
        disabledReason="Veio da importação"
        hint="Uma linha por item"
        label="Descrição"
        name="description"
      />
    </form>,
  );
  const area = screen.getByLabelText('Descrição');
  expect(area).toBeDisabled();
  expect(area.closest('.disabled-control')).not.toBeNull();
  expect(screen.getByText('Veio da importação')).toHaveClass('field-hint');
  expect(screen.queryByText('Uma linha por item')).toBeNull();
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).getAll('description')).toEqual(['Casa com quintal']);
});
