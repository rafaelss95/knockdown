import type { ReactNode } from 'react';
import { useState } from 'react';
import { copy } from '#source/client/copy.ts';
import { ViewToggle } from '#source/client/parts/view-toggle.tsx';
import {
  ListView,
  saveListView,
  storedListView,
  usePhoneScreen,
} from '#source/client/view-preference.ts';

export function DataTable<T>(props: DataTableProps<T>): ReactNode {
  const isPhone = usePhoneScreen();
  const [view, setView] = useState(() => storedListView(props.name));
  const isCardsOnly = isPhone || props.isCardsOnly === true;
  const shown = isCardsOnly ? ListView.CARDS : view;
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
      {isCardsOnly ? null : (
        <div className="data-table-head">
          <ViewToggle onChoose={choose} view={view} />
        </div>
      )}
      {shown === ListView.TABLE ? (
        <table className="sheet">
          <thead>
            <tr>
              {props.columns.map((column) => (
                <th
                  className={column.isNumber === true ? 'number' : undefined}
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
              <tr data-tone={props.rowTone?.(row) ?? undefined} key={props.rowKey(row)}>
                <th scope="row">{cellValue(first, row)}</th>
                {rest.map((column) => (
                  <td
                    className={column.isNumber === true ? 'number' : undefined}
                    data-label={column.label}
                    key={column.label}
                  >
                    {cellValue(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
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

function cellValue<T>(column: DataColumn<T>, row: T): ReactNode {
  const value = column.value(row);
  return value == null || value === '' ? copy.emptyCell : value;
}

export type DataColumn<T> = {
  isAction?: boolean | undefined;
  isCardBadge?: boolean | undefined;
  isNumber?: boolean | undefined;
  label: string;
  value: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  columns: readonly DataColumn<T>[];
  isCardsOnly?: boolean | undefined;
  name: string;
  rowKey: (row: T) => string;
  rowTone?: ((row: T) => string | null) | undefined;
  rows: readonly T[];
};
