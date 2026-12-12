import type { ReactNode } from 'react';
import '#source/client/design-system/header-grid.css';

export enum HeaderArea {
  ACTIONS = 'page-actions',
  DETAILS = 'page-details',
  SUBTITLE = 'page-subtitle',
  TITLE = 'page-title',
}

function HeaderGridRoot(props: HeaderGridProps): ReactNode {
  return (
    <header className="page-header" data-size={props.isCompact === true ? 'compact' : undefined}>
      {props.children}
    </header>
  );
}

function HeaderSlot(props: HeaderSlotProps): ReactNode {
  return <div className={props.area}>{props.children}</div>;
}

export const HeaderGrid = { Root: HeaderGridRoot, Slot: HeaderSlot } as const;

type HeaderGridProps = { children: ReactNode; isCompact?: boolean | undefined };

type HeaderSlotProps = { area: HeaderArea; children: ReactNode };
