import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { MultipleSelect, Select, SelectLook } from '#source/client/design-system/select.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, toggleOptions } from '#tests/client/controls.ts';

const options = [
  { label: copy.city, value: 'house' },
  { label: copy.neighborhood, value: 'land' },
] as const;

test('reports the chosen options of a select and a multiple select', async () => {
  const chosen = vi.fn<(value: string) => void>();
  const toggled = vi.fn<(values: readonly string[]) => void>();
  render(
    <>
      <Select
        label={copy.kind}
        look={SelectLook.CHIP}
        onChange={chosen}
        options={options}
        placeholder={copy.blankChoice}
      />
      <MultipleSelect
        defaultValues={[]}
        label={copy.kinds}
        name="kinds"
        onChange={toggled}
        options={options}
        summary={(values) => values.join('|')}
      />
    </>,
  );
  const single = screen.getByRole('combobox', { name: copy.kind });
  expect(single).toHaveTextContent(copy.blankChoice);
  await chooseOption(single, copy.neighborhood);
  expect(chosen).toHaveBeenCalledWith('land');
  const multiple = screen.getByRole('combobox', { name: copy.kinds });
  await toggleOptions(multiple, [copy.city, copy.neighborhood]);
  expect(toggled).toHaveBeenLastCalledWith(['house', 'land']);
  expect(multiple).toHaveTextContent('house|land');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
