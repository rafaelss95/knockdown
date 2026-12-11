import type { ReactNode } from 'react';
import { useState } from 'react';
import { copy } from '#source/client/copy.ts';
import { ViewToggle } from '#source/client/design-system/view-toggle.tsx';
import {
  ListView,
  saveListView,
  storedListView,
  usePhoneScreen,
} from '#source/client/view-preference.ts';

export enum TableLook {
  LOTS = 'lots',
  SHEET = 'sheet',
}

export function DataTable<T>(props: DataTableProps<T>): ReactNode {
  const isPhone = usePhoneScreen();
  const [view, setView] = useState(() => storedListView(props.name));
  const isTableOnly = props.isTableOnly === true;
  const isCardsOnly = !isTableOnly && (isPhone || props.isCardsOnly === true);
  const shown = shownView(isTableOnly, isCardsOnly, view);
  const choose = (chosen: ListView): void => {
    setView(chosen);
    saveListView(props.name, chosen);
  };
  const [first, ...rest] = props.columns;
  if (first == null) {
    return null;
  }
  return (
    <div className="data-table">
      {isCardsOnly || isTableOnly ? null : (
        <div className="data-table-head">
          <ViewToggle onChoose={choose} view={view} />
        </div>
      )}
      {shown === ListView.TABLE ? (
        <TableFrame look={props.look ?? TableLook.SHEET}>
          <thead>
            <tr>
              {props.columns.map((column) => (
                <th className={cellClassOf(column)} key={column.label} scope="col">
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
              <tr data-tone={props.rowTone?.(row) ?? undefined} key={props.rowKey(row)}>
                <th className={first.cellClass} scope="row">
                  {cellValue(first, row)}
                </th>
                {rest.map((column) => (
                  <td
                    className={cellClassOf(column)}
                    data-label={column.label}
                    data-weight={column.isStrong === true ? 'strong' : undefined}
                    key={column.label}
                  >
                    {cellValue(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </TableFrame>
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
                {rest
                  .filter((column) => column.isCardBadge === true)
                  .map((column) => (
                    <span className="data-card-badge" key={column.label}>
                      {column.value(row)}
                    </span>
                  ))}
              </div>
              <dl className="data-card-fields">
                {rest
                  .filter((column) => column.isCardBadge !== true && column.isAction !== true)
                  .map((column) => (
                    <div className="data-card-field" key={column.label}>
                      <dt>{column.label}</dt>
                      <dd>{cellValue(column, row)}</dd>
                    </div>
                  ))}
              </dl>
              {rest
                .filter((column) => column.isAction === true)
                .map((column) => (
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

function TableFrame(props: TableFrameProps): ReactNode {
  return props.look === TableLook.LOTS ? (
    <div className="lots-table-frame">
      <table className="lots-table">{props.children}</table>
    </div>
  ) : (
    <table className="sheet">{props.children}</table>
  );
}

function cellClassOf<T>(column: DataColumn<T>): string | undefined {
  const classes = [column.isNumber === true ? 'number' : '', column.cellClass ?? ''].filter(
    (name) => name.length > 0,
  );
  return classes.length === 0 ? undefined : classes.join(' ');
}

function cellValue<T>(column: DataColumn<T>, row: T): ReactNode {
  const value = column.value(row);
  return value == null || value === '' ? copy.emptyCell : value;
}

export type DataColumn<T> = {
  cellClass?: string | undefined;
  isAction?: boolean | undefined;
  isCardBadge?: boolean | undefined;
  isNumber?: boolean | undefined;
  isStrong?: boolean | undefined;
  label: string;
  value: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  columns: readonly DataColumn<T>[];
  isCardsOnly?: boolean | undefined;
  isTableOnly?: boolean | undefined;
  look?: TableLook | undefined;
  name: string;
  rowKey: (row: T) => string;
  rowTone?: ((row: T) => string | null) | undefined;
  rows: readonly T[];
};

type TableFrameProps = {
  children: ReactNode;
  look: TableLook;
};
