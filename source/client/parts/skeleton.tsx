import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { usePhoneScreen } from '#source/client/view-preference.ts';

export enum SkeletonVariant {
  FORM = 'form',
  TABLE = 'table',
}

export function ScreenSkeleton(props: ScreenSkeletonProps): ReactNode {
  const isPhone = usePhoneScreen();
  const variant =
    isPhone && props.variant === SkeletonVariant.TABLE ? SkeletonVariant.FORM : props.variant;
  const rows: readonly number[] = Array.from({ length: props.rowCount }, (_, index) => index);
  const columns: readonly number[] = Array.from({ length: props.columnCount }, (_, index) => index);
  return (
    <output aria-busy="true" aria-label={copy.loading} className="skeleton">
      <div className="skeleton-header">
        <span className="skeleton-bar" data-size="title" />
        <span className="skeleton-bar" data-size="line" />
      </div>
      <div className="skeleton-body" data-variant={variant}>
        {rows.map((row) => (
          <div className="skeleton-item" key={row}>
            <span className="skeleton-bar" data-size="media" />
            {columns.map((column) => (
              <span className="skeleton-bar" key={column} />
            ))}
          </div>
        ))}
      </div>
    </output>
  );
}

type ScreenSkeletonProps = {
  columnCount: number;
  rowCount: number;
  variant: SkeletonVariant;
};
