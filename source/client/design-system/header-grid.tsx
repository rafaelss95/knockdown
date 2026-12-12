import type { ReactNode } from 'react';
import '#source/client/design-system/header-grid.css';

export enum HeaderArea {
  ACTIONS = 'page-actions',
  DETAILS = 'page-details',
  SUBTITLE = 'page-subtitle',
  TITLE = 'page-title',
}

export function HeaderGrid(props: HeaderGridProps): ReactNode {
  return (
    <header className="page-header" data-size={props.isCompact === true ? 'compact' : undefined}>
      {props.children}
    </header>
  );
}

export function HeaderSlot(props: HeaderSlotProps): ReactNode {
  return <div className={props.area}>{props.children}</div>;
}

type HeaderGridProps = { readonly children: ReactNode; readonly isCompact?: boolean | undefined };

type HeaderSlotProps = { readonly area: HeaderArea; readonly children: ReactNode };
