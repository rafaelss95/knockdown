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
    <output aria-busy="true" aria-label={designText().loading} className="skeleton">
      <div className="page-header">
        {props.hasBreadcrumb === true ? (
          <div className="breadcrumb">
            <span className="skeleton-bar" data-size="crumb" />
          </div>
        ) : null}
        <div className="page-title">
          <span className="skeleton-bar" data-size="title" />
        </div>
        {props.hasActions === true ? (
          <div className="page-actions">
            <span className="skeleton-bar" data-size="actions" />
          </div>
        ) : null}
        {props.hasSubtitle === false ? null : (
          <div className="page-subtitle">
            <span className="skeleton-bar" data-size="line" />
          </div>
        )}
        {props.hasDetails === true ? (
          <div className="page-details skeleton-details">
            <span className="skeleton-bar" data-size="chips" />
            <span className="skeleton-bar" data-size="line" />
          </div>
        ) : null}
      </div>
      {(props.sections ?? []).map((section, index) => (
        <span className="skeleton-bar" data-size={section} key={`${section}-${String(index)}`} />
      ))}
      <ShapedRows
        columnCount={props.columnCount}
        rowCount={props.rowCount}
        variant={props.variant}
      />
    </output>
  );
}

export function ListSkeleton(props: SkeletonShape): ReactNode {
  return (
    <output aria-busy="true" aria-label={designText().loading} className="skeleton">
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
  const rows: readonly number[] = Array.from({ length: props.rowCount }, (_, index) => index);
  const columns: readonly number[] = Array.from({ length: props.columnCount }, (_, index) => index);
  return <SkeletonRows columns={columns} rows={rows} variant={variant} />;
}

function SkeletonRows(props: SkeletonRowsProps): ReactNode {
  switch (props.variant) {
    case SkeletonVariant.COLUMNS:
      return <SkeletonColumns columns={props.columns} rows={props.rows} />;
    case SkeletonVariant.CARDS:
      return <SkeletonCards columns={props.columns} rows={props.rows} />;
    case SkeletonVariant.FORM:
    case SkeletonVariant.TABLE:
      return <SkeletonList columns={props.columns} rows={props.rows} variant={props.variant} />;
  }
}

function SkeletonCards(props: SkeletonColumnsProps): ReactNode {
  return (
    <div className="card-grid">
      {props.rows.map((row) => (
        <div className="skeleton-card" key={row}>
          <span className="skeleton-bar" data-size="photo" />
          {props.columns.map((column) => (
            <span className="skeleton-bar" key={column} />
          ))}
          <span className="skeleton-bar" data-size="footer" />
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
        <div className="skeleton-item" key={row}>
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
        <div className="skeleton-head">
          {props.columns.map((column) => (
            <span className="skeleton-bar" data-size="caption" key={column} />
          ))}
        </div>
      );
  }
}

type SkeletonColumnsProps = {
  readonly columns: readonly number[];
  readonly rows: readonly number[];
};

type SkeletonHeadProps = { readonly columns: readonly number[]; readonly variant: SkeletonVariant };

type SkeletonRowsProps = {
  readonly columns: readonly number[];
  readonly rows: readonly number[];
  readonly variant: SkeletonVariant;
};

export type SkeletonShape = {
  readonly columnCount: number;
  readonly hasActions?: boolean | undefined;
  readonly hasBreadcrumb?: boolean | undefined;
  readonly hasDetails?: boolean | undefined;
  readonly hasSubtitle?: boolean | undefined;
  readonly rowCount: number;
  readonly sections?: readonly SkeletonSection[] | undefined;
  readonly variant: SkeletonVariant;
};

type RowsShape = {
  readonly columnCount: number;
  readonly rowCount: number;
  readonly variant: SkeletonVariant;
};
