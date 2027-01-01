import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import { designText } from '#source/client/design-system/design-text';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { SelectCheck } from '#source/client/design-system/select-check';
import '#source/client/design-system/data-view.css';
import '#source/client/design-system/stretched-link.css';
import '#source/client/design-system/typography.css';
import {
  StretchedCheckbox,
  StretchedCheckboxLook,
} from '#source/client/design-system/stretched-checkbox';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';
import {
  ListView,
  useListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';

export enum ColumnEmphasis {
  SOFT = 'soft',
  STRONG = 'strong',
}

export enum ColumnWidth {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
  XLARGE = 'xlarge',
}

export enum DataViewLook {
  FRAMED = 'framed',
  SHEET = 'sheet',
}

export function DataView<T>(props: DataViewProps<T>): ReactNode {
  const isSmallScreen = useSmallScreen();
  const { chooseView, listView } = useListView(props.name);
  const isTableOnly = props.isTableOnly === true;
  const isCardsOnly = !isTableOnly && (isSmallScreen || props.isCardsOnly === true);
  const shown = shownView(isTableOnly, isCardsOnly, listView);
  const { columns, selection } = props;
  const chooseRow = useLatestCallback((key: string, isChosen: boolean): void => {
    selection?.onChange(toggled(selection.chosenKeys, key, isChosen));
  });
  if (columns.length === 0) {
    return null;
  }
  return (
    <div className="data-view" data-part="data-view">
      {isCardsOnly || isTableOnly ? null : (
        <div className="data-view-head">
          <ViewToggle onChoose={chooseView} view={listView} />
        </div>
      )}
      {isTable(shown) ? (
        <DataSheet onChoose={chooseRow} view={props} />
      ) : (
        <ul className="data-cards">
          {props.rows.map((row) => (
            <DataCard
              columns={columns}
              key={props.rowKey(row)}
              row={row}
              tone={props.rowTone?.(row) ?? null}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function DataSheet<T>({ onChoose, view }: DataSheetProps<T>): ReactNode {
  const { columns, rowKey, rows, selection } = view;
  return (
    <SheetFrame look={view.look ?? DataViewLook.SHEET}>
      <SheetHead columns={columns} rowKeys={rows.map((row) => rowKey(row))} selection={selection} />
      <tbody>
        {rows.map((row) => (
          <SheetRow
            checkLabel={selection?.rowLabel(row) ?? null}
            columns={columns}
            isChosen={selection?.chosenKeys.has(rowKey(row)) === true}
            key={rowKey(row)}
            onChoose={onChoose}
            row={row}
            rowKey={rowKey(row)}
            tone={view.rowTone?.(row) ?? null}
          />
        ))}
      </tbody>
    </SheetFrame>
  );
}

function SheetHead<T>({ columns, rowKeys, selection }: SheetHeadProps<T>): ReactNode {
  return (
    <thead>
      <tr>
        {selection == null ? null : (
          <th className="sheet-cell sheet-column-head" data-width="check" scope="col">
            <SelectCheck
              isChecked={isEveryRowChosen(selection, rowKeys)}
              label={selection.allLabel}
              onChange={(isChecked) => {
                selection.onChange(new Set(isChecked ? rowKeys : []));
              }}
            />
          </th>
        )}
        {columns.map((column) => (
          <th
            className="sheet-cell sheet-column-head"
            data-align={alignmentOf(column)}
            data-width={column.width}
            key={column.label}
            scope="col"
          >
            {column.isAction === true ? (
              <span className="visually-hidden">{column.label}</span>
            ) : (
              column.label
            )}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function DataCard<T>({ columns, row, tone }: DataCardProps<T>): ReactNode {
  const [first, ...rest] = columns;
  return (
    <li className="data-card" data-tone={tone ?? undefined}>
      <div className="data-card-title">
        {first?.value(row)}
        {badgeColumns(rest).map((column) => (
          <span className="data-card-badge" key={column.label}>
            {column.value(row)}
          </span>
        ))}
      </div>
      <DefinitionList.Root look={DefinitionLook.GRID}>
        {fieldColumns(rest).map((column) => (
          <DefinitionList.Item
            key={column.label}
            term={
              <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
                {column.label}
              </Text>
            }
          >
            <Text isNumeric size={TextSize.BODY}>
              {cellValue(column, row)}
            </Text>
          </DefinitionList.Item>
        ))}
      </DefinitionList.Root>
      {actionColumns(rest).map((column) => (
        <div className="data-card-actions" key={column.label}>
          {column.value(row)}
        </div>
      ))}
    </li>
  );
}

function SheetRow<T>(props: SheetRowProps<T>): ReactNode {
  const { checkLabel, columns, isChosen, onChoose, row, rowKey, tone } = props;
  return useMemo(() => {
    const [first, ...rest] = columns;
    return (
      <tr
        className="sheet-row"
        data-part="sheet-row"
        data-selected={isChosen ? 'true' : undefined}
        data-tone={tone ?? undefined}
      >
        {checkLabel == null ? null : (
          <td className="sheet-cell" data-width="check">
            <StretchedCheckbox
              isChecked={isChosen}
              label={checkLabel}
              look={StretchedCheckboxLook.ROW}
              onChange={(isChecked) => {
                onChoose(rowKey, isChecked);
              }}
            />
          </td>
        )}
        {first == null ? null : (
          <th
            className="sheet-cell sheet-row-head"
            data-emphasis={first.emphasis}
            data-width={first.width}
            scope="row"
          >
            {cellValue(first, row)}
          </th>
        )}
        {rest.map((column) => (
          <td
            className="sheet-cell"
            data-align={alignmentOf(column)}
            data-emphasis={column.emphasis}
            data-width={column.width}
            key={column.label}
          >
            {cellValue(column, row)}
          </td>
        ))}
      </tr>
    );
  }, [checkLabel, columns, isChosen, onChoose, row, rowKey, tone]);
}

function shownView(isTableOnly: boolean, isCardsOnly: boolean, chosen: ListView): ListView {
  if (isTableOnly) {
    return ListView.TABLE;
  }
  return isCardsOnly ? ListView.CARDS : chosen;
}

export function toggled(
  keys: ReadonlySet<string>,
  key: string,
  isChosen: boolean,
): ReadonlySet<string> {
  const next = new Set(keys);
  if (isChosen) {
    next.add(key);
  } else {
    next.delete(key);
  }
  return next;
}

function isEveryRowChosen<T>(selection: RowSelection<T>, rowKeys: ReadonlyArray<string>): boolean {
  return rowKeys.length > 0 && rowKeys.every((key) => selection.chosenKeys.has(key));
}

function isTable(view: ListView): boolean {
  switch (view) {
    case ListView.CARDS:
      return false;
    case ListView.TABLE:
      return true;
  }
}

function SheetFrame(props: SheetFrameProps): ReactNode {
  switch (props.look) {
    case DataViewLook.FRAMED:
      return (
        <div className="sheet-frame">
          <table className="sheet" data-look={DataViewLook.FRAMED}>
            {props.children}
          </table>
        </div>
      );
    case DataViewLook.SHEET:
      return <table className="sheet">{props.children}</table>;
  }
}

function badgeColumns<T>(columns: ReadonlyArray<DataColumn<T>>): ReadonlyArray<DataColumn<T>> {
  return columns.filter((column) => column.isCardBadge === true);
}

function fieldColumns<T>(columns: ReadonlyArray<DataColumn<T>>): ReadonlyArray<DataColumn<T>> {
  return columns.filter((column) => column.isCardBadge !== true && column.isAction !== true);
}

function actionColumns<T>(columns: ReadonlyArray<DataColumn<T>>): ReadonlyArray<DataColumn<T>> {
  return columns.filter((column) => column.isAction === true);
}

function alignmentOf<T>(column: DataColumn<T>): string | undefined {
  return column.isNumeric === true || column.isAction === true ? 'end' : undefined;
}

function cellValue<T>(column: DataColumn<T>, row: T): ReactNode {
  const value = column.value(row);
  const isEmpty = value == null || (typeof value === 'string' && value.length === 0);
  return isEmpty ? designText().emptyCell : value;
}

type DataCardProps<T> = { columns: ReadonlyArray<DataColumn<T>>; row: T; tone: Tone | null };

export type DataColumn<T> = {
  emphasis?: ColumnEmphasis | undefined;
  isAction?: boolean | undefined;
  isCardBadge?: boolean | undefined;
  isNumeric?: boolean | undefined;
  label: string;
  value: (row: T) => ReactNode;
  width?: ColumnWidth | undefined;
};

type DataSheetProps<T> = {
  onChoose: (rowKey: string, isChosen: boolean) => void;
  view: DataViewProps<T>;
};

type DataViewProps<T> = {
  columns: ReadonlyArray<DataColumn<T>>;
  isCardsOnly?: boolean | undefined;
  isTableOnly?: boolean | undefined;
  look?: DataViewLook | undefined;
  name: string;
  rowKey: (row: T) => string;
  rowTone?: ((row: T) => Tone | null) | undefined;
  rows: ReadonlyArray<T>;
  selection?: RowSelection<T> | undefined;
};

type RowSelection<T> = {
  allLabel: string;
  chosenKeys: ReadonlySet<string>;
  onChange: (keys: ReadonlySet<string>) => void;
  rowLabel: (row: T) => string;
};

type SheetFrameProps = { children: ReactNode; look: DataViewLook };

type SheetHeadProps<T> = {
  columns: ReadonlyArray<DataColumn<T>>;
  rowKeys: ReadonlyArray<string>;
  selection: RowSelection<T> | undefined;
};

type SheetRowProps<T> = {
  checkLabel: string | null;
  columns: ReadonlyArray<DataColumn<T>>;
  isChosen: boolean;
  onChoose: (rowKey: string, isChosen: boolean) => void;
  row: T;
  rowKey: string;
  tone: Tone | null;
};
