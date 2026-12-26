import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { MultipleSelect, Select, SelectLook } from '#source/client/design-system/select';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, toggleOptions } from '#tests/client/controls';

const options = [
  { label: screenCopy.address.city, value: 'house' },
  { label: screenCopy.address.neighborhood, value: 'land' },
] as const;

test('reports the chosen options of a select and a multiple select', async () => {
  const chosen = vi.fn<(value: string) => void>();
  const toggled = vi.fn<(values: ReadonlyArray<string>) => void>();
  render(
    <>
      <Select
        label={screenCopy.property.kind}
        look={SelectLook.CHIP}
        onChange={chosen}
        options={options}
        placeholder={copy.common.blankChoice}
      />
      <MultipleSelect
        defaultValues={[]}
        label={screenCopy.property.kinds}
        name="kinds"
        onChange={toggled}
        options={options}
        summary={(values) => values.join('|')}
      />
    </>,
  );
  const single = screen.getByRole('combobox', { name: screenCopy.property.kind });
  expect(single).toHaveTextContent(copy.common.blankChoice);
  await chooseOption(single, screenCopy.address.neighborhood);
  expect(chosen).toHaveBeenCalledWith('land');
  const multiple = screen.getByRole('combobox', { name: screenCopy.property.kinds });
  await toggleOptions(multiple, [screenCopy.address.city, screenCopy.address.neighborhood]);
  expect(toggled).toHaveBeenLastCalledWith(['house', 'land']);
  expect(multiple).toHaveTextContent('house|land');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
