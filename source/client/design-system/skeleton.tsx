import type { ReactNode } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { useSmallScreen } from '#source/client/design-system/view-preference';

export enum SkeletonSection {
  PANEL = 'panel',
  TOOLBAR = 'toolbar',
}

export enum SkeletonVariant {
  FORM = 'form',
  TABLE = 'table',
}

export function ScreenSkeleton(props: ScreenSkeletonProps): ReactNode {
  const isSmallScreen = useSmallScreen();
  const variant =
    isSmallScreen && props.variant === SkeletonVariant.TABLE ? SkeletonVariant.FORM : props.variant;
  const rows: readonly number[] = Array.from({ length: props.rowCount }, (_, index) => index);
  const columns: readonly number[] = Array.from({ length: props.columnCount }, (_, index) => index);
  return (
    <output aria-busy="true" aria-label={designText().loading} className="skeleton">
      <div className="page-header">
        <div className="page-title">
          <span className="skeleton-bar" data-size="title" />
        </div>
        <div className="page-subtitle">
          <span className="skeleton-bar" data-size="line" />
        </div>
      </div>
      {(props.sections ?? []).map((section, index) => (
        <span className="skeleton-bar" data-size={section} key={`${section}-${String(index)}`} />
      ))}
      <SkeletonRows columns={columns} rows={rows} variant={variant} />
    </output>
  );
}

export function ListSkeleton(props: ScreenSkeletonProps): ReactNode {
  const isSmallScreen = useSmallScreen();
  const variant =
    isSmallScreen && props.variant === SkeletonVariant.TABLE ? SkeletonVariant.FORM : props.variant;
  const rows: readonly number[] = Array.from({ length: props.rowCount }, (_, index) => index);
  const columns: readonly number[] = Array.from({ length: props.columnCount }, (_, index) => index);
  return (
    <output aria-busy="true" aria-label={designText().loading} className="skeleton">
      <SkeletonRows columns={columns} rows={rows} variant={variant} />
    </output>
  );
}

function SkeletonRows(props: SkeletonRowsProps): ReactNode {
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

type SkeletonHeadProps = {
  columns: readonly number[];
  variant: SkeletonVariant;
};

type SkeletonRowsProps = {
  columns: readonly number[];
  rows: readonly number[];
  variant: SkeletonVariant;
};

type ScreenSkeletonProps = {
  columnCount: number;
  rowCount: number;
  sections?: readonly SkeletonSection[] | undefined;
  variant: SkeletonVariant;
};
