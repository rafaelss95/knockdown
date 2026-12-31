import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { noop } from '#source/client/design-system/noop';
import { Tone } from '#source/client/design-system/tone';
import { screenCopy } from '#source/client/texts/screen-copy';
import { selectLotText } from '#source/client/texts/selection-texts';
import { markupProblems } from '#tests/client/clean-markup';
import { roleAround } from '#tests/client/parts';
import { smallScreen } from '#tests/client/small-screen';
import { COAST_CITY, fakeLabel, SAMPLE_CITY } from '#tests/support/fake';

const ALL_LABEL = fakeLabel();
const SHORT_NAME_LENGTH = 4;
const TABLE_ROW_COUNT = 3;
const CARD_COUNT = 2;

test('shows records as a table or as cards and only as cards on a small screen', () => {
  const columns = [
    { label: screenCopy.address.city, value: (row: string): string => row },
    {
      isNumeric: true,
      label: screenCopy.address.neighborhood,
      value: (row: string): number => row.length,
    },
  ];
  const view = render(
    <DataView
      columns={columns}
      name="parts"
      rowKey={(row) => row}
      rows={[SAMPLE_CITY, 'Bom']}
      rowTone={toneOfName}
    />,
  );
  expect(screen.getAllByRole('row')).toHaveLength(TABLE_ROW_COUNT);
  fireEvent.click(screen.getByRole('button', { name: copy.view.cards }));
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(CARD_COUNT);
  view.unmount();
  smallScreen();
  render(<DataView columns={[]} name="empty" rowKey={(row: string) => row} rows={[]} />);
  render(
    <DataView columns={columns} name="small-screen" rowKey={(row) => row} rows={[SAMPLE_CITY]} />,
  );
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('button', { name: copy.view.cards })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

function ChoosableTable(props: ChoosableTableProps): ReactNode {
  const [chosenKeys, setChosenKeys] = useState<ReadonlySet<string>>(new Set());
  return (
    <DataView
      columns={[{ label: screenCopy.address.city, value: (row: string) => row }]}
      isTableOnly
      name="choosable"
      rowKey={(row) => row}
      rows={props.rows}
      selection={{
        allLabel: ALL_LABEL,
        chosenKeys,
        onChange: (keys) => {
          setChosenKeys(keys);
          props.onChange(keys);
        },
        rowLabel: (row) => selectLotText(row),
      }}
    />
  );
}

test('chooses rows one by one or all at once and marks the chosen rows', () => {
  const onChange = vi.fn<(keys: ReadonlySet<string>) => void>();
  render(<ChoosableTable onChange={onChange} rows={[SAMPLE_CITY, COAST_CITY]} />);
  const all = screen.getByRole('checkbox', { name: ALL_LABEL });
  expect(all).not.toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: selectLotText(COAST_CITY) }));
  expect(onChange).toHaveBeenLastCalledWith(new Set([COAST_CITY]));
  expect(screen.getByRole('checkbox', { name: selectLotText(COAST_CITY) })).toBeChecked();
  const coast = screen.getByRole('checkbox', { name: selectLotText(COAST_CITY) });
  expect(roleAround(coast, 'row')).toHaveAttribute('data-selected', 'true');
  fireEvent.click(all);
  expect(onChange).toHaveBeenLastCalledWith(new Set([SAMPLE_CITY, COAST_CITY]));
  expect(screen.getByRole('checkbox', { name: ALL_LABEL })).toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: selectLotText(SAMPLE_CITY) }));
  expect(onChange).toHaveBeenLastCalledWith(new Set([COAST_CITY]));
  fireEvent.click(screen.getByRole('checkbox', { name: ALL_LABEL }));
  fireEvent.click(screen.getByRole('checkbox', { name: ALL_LABEL }));
  expect(onChange).toHaveBeenLastCalledWith(new Set());
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('leaves the choice of all rows off when there are no rows', () => {
  render(<ChoosableTable onChange={noop} rows={[]} />);
  expect(screen.getByRole('checkbox', { name: ALL_LABEL })).not.toBeChecked();
});

function toneOfName(name: string): Tone | null {
  return name.length > SHORT_NAME_LENGTH ? Tone.DANGER : null;
}

type ChoosableTableProps = {
  onChange: (keys: ReadonlySet<string>) => void;
  rows: ReadonlyArray<string>;
};
