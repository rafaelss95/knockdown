import type { ReactNode } from 'react';
import { useState } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { SelectCheck } from '#source/client/design-system/select-check';
import {
  StretchedCheckbox,
  StretchedCheckboxLook,
} from '#source/client/design-system/stretched-checkbox';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';
import {
  ListView,
  saveListView,
  storedListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';
import '#source/client/design-system/data-view.css';
import '#source/client/design-system/stretched-link.css';
import '#source/client/design-system/typography.css';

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
  const [view, setView] = useState(() => storedListView(props.name));
  const isTableOnly = props.isTableOnly === true;
  const isCardsOnly = !isTableOnly && (isSmallScreen || props.isCardsOnly === true);
  const shown = shownView(isTableOnly, isCardsOnly, view);
  const choose = (chosen: ListView): void => {
    setView(chosen);
    saveListView(props.name, chosen);
  };
  const [first, ...rest] = props.columns;
  if (first == null) {
    return null;
  }
  const { selection } = props;
  const rowKeys = props.rows.map((row) => props.rowKey(row));
  const badges = badgeColumns(rest);
  const fields = fieldColumns(rest);
  const actions = actionColumns(rest);
  return (
    <div className="data-view">
      {isCardsOnly || isTableOnly ? null : (
        <div className="data-view-head">
          <ViewToggle onChoose={choose} view={view} />
        </div>
      )}
      {isTable(shown) ? (
        <SheetFrame look={props.look ?? DataViewLook.SHEET}>
          <thead>
            <tr>
              {selection == null ? null : (
                <th className="sheet-cell sheet-column-head" data-width="check" scope="col">
                  <SelectCheck
                    isChecked={isEveryRowChosen(selection, rowKeys)}
                    label={selection.allLabel}
                    onChange={(isChecked) => selection.onChange(new Set(isChecked ? rowKeys : []))}
                  />
                </th>
              )}
              {props.columns.map((column) => (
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
          <tbody>
            {props.rows.map((row) => (
              <tr
                className="sheet-row"
                data-selected={
                  selection?.chosenKeys.has(props.rowKey(row)) === true ? 'true' : undefined
                }
                data-tone={props.rowTone?.(row) ?? undefined}
                key={props.rowKey(row)}
              >
                {selection == null ? null : (
                  <td className="sheet-cell" data-width="check">
                    <StretchedCheckbox
                      isChecked={selection.chosenKeys.has(props.rowKey(row))}
                      label={selection.rowLabel(row)}
                      look={StretchedCheckboxLook.ROW}
                      onChange={(isChecked) =>
                        selection.onChange(
                          toggled(selection.chosenKeys, props.rowKey(row), isChecked),
                        )
                      }
                    />
                  </td>
                )}
                <th
                  className="sheet-cell sheet-row-head"
                  data-emphasis={first.emphasis}
                  data-width={first.width}
                  scope="row"
                >
                  {cellValue(first, row)}
                </th>
                {rest.map((column) => (
                  <td
                    className="sheet-cell"
                    data-align={alignmentOf(column)}
                    data-emphasis={column.emphasis}
                    data-label={column.label}
                    data-width={column.width}
                    key={column.label}
                  >
                    {cellValue(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </SheetFrame>
      ) : (
        <ul className="data-cards">
          {props.rows.map((row) => (
            <li
              className="data-card"
              data-tone={props.rowTone?.(row) ?? undefined}
              key={props.rowKey(row)}
            >
              <div className="data-card-title">
                {first.value(row)}
                {badges.map((column) => (
                  <span className="data-card-badge" key={column.label}>
                    {column.value(row)}
                  </span>
                ))}
              </div>
              <DefinitionList look={DefinitionLook.GRID}>
                {fields.map((column) => (
                  <Definition
                    key={column.label}
                    term={
                      <Text size={TextSize.TINY} tone={TextTone.SOFT}>
                        {column.label}
                      </Text>
                    }
                  >
                    <Text isNumeric size={TextSize.BODY}>
                      {cellValue(column, row)}
                    </Text>
                  </Definition>
                ))}
              </DefinitionList>
              {actions.map((column) => (
                <div className="data-card-actions" key={column.label}>
                  {column.value(row)}
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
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

function isEveryRowChosen<T>(selection: RowSelection<T>, rowKeys: readonly string[]): boolean {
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

function badgeColumns<T>(columns: readonly DataColumn<T>[]): readonly DataColumn<T>[] {
  return columns.filter((column) => column.isCardBadge === true);
}

function fieldColumns<T>(columns: readonly DataColumn<T>[]): readonly DataColumn<T>[] {
  return columns.filter((column) => column.isCardBadge !== true && column.isAction !== true);
}

function actionColumns<T>(columns: readonly DataColumn<T>[]): readonly DataColumn<T>[] {
  return columns.filter((column) => column.isAction === true);
}

function alignmentOf<T>(column: DataColumn<T>): string | undefined {
  return column.isNumeric === true || column.isAction === true ? 'end' : undefined;
}

function cellValue<T>(column: DataColumn<T>, row: T): ReactNode {
  const value = column.value(row);
  return value == null || value === '' ? designText().emptyCell : value;
}

export type DataColumn<T> = {
  readonly emphasis?: ColumnEmphasis | undefined;
  readonly isAction?: boolean | undefined;
  readonly isCardBadge?: boolean | undefined;
  readonly isNumeric?: boolean | undefined;
  readonly label: string;
  readonly value: (row: T) => ReactNode;
  readonly width?: ColumnWidth | undefined;
};

type DataViewProps<T> = {
  readonly columns: readonly DataColumn<T>[];
  readonly isCardsOnly?: boolean | undefined;
  readonly isTableOnly?: boolean | undefined;
  readonly look?: DataViewLook | undefined;
  readonly name: string;
  readonly rowKey: (row: T) => string;
  readonly rowTone?: ((row: T) => string | null) | undefined;
  readonly rows: readonly T[];
  readonly selection?: RowSelection<T> | undefined;
};

type RowSelection<T> = {
  readonly allLabel: string;
  readonly chosenKeys: ReadonlySet<string>;
  readonly onChange: (keys: ReadonlySet<string>) => void;
  readonly rowLabel: (row: T) => string;
};

type SheetFrameProps = { readonly children: ReactNode; readonly look: DataViewLook };
