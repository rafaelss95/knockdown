import type { ReactNode } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import '#source/client/design-system/breadcrumb.css';
import '#source/client/design-system/layout.css';
import '#source/client/design-system/media-card.css';
import '#source/client/design-system/header-grid.css';
import '#source/client/design-system/skeleton.css';

export enum SkeletonSection {
  PANEL = 'panel',
  TABS = 'tabs',
  TOOLBAR = 'toolbar',
}

export enum SkeletonVariant {
  CARDS = 'cards',
  COLUMNS = 'columns',
  FORM = 'form',
  TABLE = 'table',
}

export function ScreenSkeleton(props: SkeletonShape): ReactNode {
  return (
    <output
      aria-busy="true"
      aria-label={designText().loading}
      className="skeleton"
      data-part="skeleton"
    >
      <div className="page-header" data-part="skeleton-header">
        {props.hasBreadcrumb === true ? (
          <div className="breadcrumb">
            <span className="skeleton-bar" data-size="crumb" />
          </div>
        ) : null}
        <SkeletonTitle />
        {props.hasActions === true ? (
          <div className="page-actions">
            <span className="skeleton-bar" data-size="actions" />
          </div>
        ) : null}
        {props.hasSubtitle === false ? null : (
          <div className="page-subtitle">
            <span className="skeleton-line">
              <span className="skeleton-bar" data-size="line" />
            </span>
          </div>
        )}
        {props.hasDetails === true ? (
          <div className="page-details skeleton-details">
            <span className="skeleton-bar" data-size="chips" />
            <span className="skeleton-line">
              <span className="skeleton-bar" data-size="line" />
            </span>
          </div>
        ) : null}
      </div>
      <SkeletonSections sections={props.sections ?? []} />
      <ShapedRows
        columnCount={props.columnCount}
        rowCount={props.rowCount}
        variant={props.variant}
      />
    </output>
  );
}

function SkeletonTitle(): ReactNode {
  return (
    <div className="page-title" data-part="skeleton-title">
      <span className="skeleton-line">
        <span className="skeleton-bar" data-size="title" />
      </span>
    </div>
  );
}

function SkeletonSections(props: SkeletonSectionsProps): ReactNode {
  return props.sections.map((section, index) => (
    <span
      className="skeleton-bar"
      data-part="skeleton-section"
      data-size={section}
      key={`${section}-${String(index)}`}
    />
  ));
}

export function ListSkeleton(props: SkeletonShape): ReactNode {
  return (
    <output
      aria-busy="true"
      aria-label={designText().loading}
      className="skeleton"
      data-part="skeleton"
    >
      <ShapedRows
        columnCount={props.columnCount}
        rowCount={props.rowCount}
        variant={props.variant}
      />
    </output>
  );
}

function ShapedRows(props: RowsShape): ReactNode {
  const isSmallScreen = useSmallScreen();
  const variant =
    isSmallScreen && props.variant === SkeletonVariant.TABLE ? SkeletonVariant.FORM : props.variant;
  const rows: ReadonlyArray<number> = Array.from(
    { length: props.rowCount },
    (_item, index) => index,
  );
  const columns: ReadonlyArray<number> = Array.from(
    { length: props.columnCount },
    (_item, index) => index,
  );
  return <SkeletonRows columns={columns} rows={rows} variant={variant} />;
}

function SkeletonRows(props: SkeletonRowsProps): ReactNode {
  switch (props.variant) {
    case SkeletonVariant.CARDS:
      return <SkeletonCards columns={props.columns} rows={props.rows} />;
    case SkeletonVariant.COLUMNS:
      return <SkeletonColumns columns={props.columns} rows={props.rows} />;
    case SkeletonVariant.FORM:
    case SkeletonVariant.TABLE:
      return <SkeletonList columns={props.columns} rows={props.rows} variant={props.variant} />;
  }
}

function SkeletonCards(props: SkeletonColumnsProps): ReactNode {
  return (
    <div className="card-grid" data-part="skeleton-grid">
      {props.rows.map((row) => (
        <div className="skeleton-card" data-part="skeleton-card" key={row}>
          <span className="skeleton-bar" data-size="photo" />
          <div className="skeleton-card-body">
            {props.columns.map((column) => (
              <span className="skeleton-bar" key={column} />
            ))}
            <span className="skeleton-bar" data-size="footer" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonColumns(props: SkeletonColumnsProps): ReactNode {
  return (
    <div className="columns">
      <div className="skeleton-column">
        {props.rows.map((row) => (
          <span className="skeleton-bar" data-size="panel" key={row} />
        ))}
      </div>
      <div className="skeleton-column">
        {props.columns.map((column) => (
          <span className="skeleton-bar" data-size="aside" key={column} />
        ))}
      </div>
    </div>
  );
}

function SkeletonList(props: SkeletonRowsProps): ReactNode {
  return (
    <div className="skeleton-body" data-variant={props.variant}>
      <SkeletonHead columns={props.columns} variant={props.variant} />
      {props.rows.map((row) => (
        <div className="skeleton-item" data-part="skeleton-item" key={row}>
          <span className="skeleton-bar" data-size="media" />
          {props.columns.map((column) => (
            <span className="skeleton-bar" key={column} />
          ))}
        </div>
      ))}
    </div>
  );
}

function SkeletonHead(props: SkeletonHeadProps): ReactNode {
  switch (props.variant) {
    case SkeletonVariant.CARDS:
    case SkeletonVariant.COLUMNS:
    case SkeletonVariant.FORM:
      return null;
    case SkeletonVariant.TABLE:
      return (
        <div className="skeleton-head" data-part="skeleton-head">
          {props.columns.map((column) => (
            <span className="skeleton-bar" data-size="caption" key={column} />
          ))}
        </div>
      );
  }
}

type RowsShape = { columnCount: number; rowCount: number; variant: SkeletonVariant };

type SkeletonColumnsProps = { columns: ReadonlyArray<number>; rows: ReadonlyArray<number> };

type SkeletonHeadProps = { columns: ReadonlyArray<number>; variant: SkeletonVariant };

type SkeletonRowsProps = {
  columns: ReadonlyArray<number>;
  rows: ReadonlyArray<number>;
  variant: SkeletonVariant;
};

type SkeletonSectionsProps = { sections: ReadonlyArray<SkeletonSection> };

export type SkeletonShape = {
  columnCount: number;
  hasActions?: boolean | undefined;
  hasBreadcrumb?: boolean | undefined;
  hasDetails?: boolean | undefined;
  hasSubtitle?: boolean | undefined;
  rowCount: number;
  sections?: ReadonlyArray<SkeletonSection> | undefined;
  variant: SkeletonVariant;
};
