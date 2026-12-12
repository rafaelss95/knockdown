import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { MultipleSelect, Select, SelectLook } from '#source/client/design-system/select';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, toggleOptions } from '#tests/client/controls';

const options = [
  { label: copy.address.city, value: 'house' },
  { label: copy.address.neighborhood, value: 'land' },
] as const;

test('reports the chosen options of a select and a multiple select', async () => {
  const chosen = vi.fn<(value: string) => void>();
  const toggled = vi.fn<(values: readonly string[]) => void>();
  render(
    <>
      <Select
        label={copy.property.kind}
        look={SelectLook.CHIP}
        onChange={chosen}
        options={options}
        placeholder={copy.common.blankChoice}
      />
      <MultipleSelect
        defaultValues={[]}
        label={copy.property.kinds}
        name="kinds"
        onChange={toggled}
        options={options}
        summary={(values) => values.join('|')}
      />
    </>,
  );
  const single = screen.getByRole('combobox', { name: copy.property.kind });
  expect(single).toHaveTextContent(copy.common.blankChoice);
  await chooseOption(single, copy.address.neighborhood);
  expect(chosen).toHaveBeenCalledWith('land');
  const multiple = screen.getByRole('combobox', { name: copy.property.kinds });
  await toggleOptions(multiple, [copy.address.city, copy.address.neighborhood]);
  expect(toggled).toHaveBeenLastCalledWith(['house', 'land']);
  expect(multiple).toHaveTextContent('house|land');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
