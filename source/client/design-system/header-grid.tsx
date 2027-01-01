import type { ReactNode, RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import '#source/client/design-system/header-grid.css';

export enum HeaderArea {
  ACTIONS = 'page-actions',
  BAR_TITLE = 'page-bar-title',
  DETAILS = 'page-details',
  SUBTITLE = 'page-subtitle',
  TITLE = 'page-title',
}

function HeaderGridRoot(props: HeaderGridProps): ReactNode {
  const header = useRef<HTMLElement>(null);
  const hasBar = props.bar != null;
  const isAway = useIsAway(header, hasBar);
  return (
    <>
      <header className="page-header" data-has-bar={hasBar} data-part="page-header" ref={header}>
        {props.children}
      </header>
      {hasBar ? (
        <div className="page-bar-place">
          {isAway ? <div className="page-bar">{props.bar}</div> : null}
        </div>
      ) : null}
    </>
  );
}

function HeaderSlot(props: HeaderSlotProps): ReactNode {
  return <div className={props.area}>{props.children}</div>;
}

function useIsAway(target: RefObject<HTMLElement | null>, isWatching: boolean): boolean {
  const [isAway, setIsAway] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (element == null || !isWatching || typeof IntersectionObserver !== 'function') {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      setIsAway(entries.at(-1)?.isIntersecting === false);
    });
    observer.observe(element);
    return (): void => {
      observer.unobserve(element);
    };
  }, [isWatching, target]);
  return isAway;
}

export const HeaderGrid = { Root: HeaderGridRoot, Slot: HeaderSlot } as const;

type HeaderGridProps = { bar?: ReactNode; children: ReactNode };

type HeaderSlotProps = { area: HeaderArea; children: ReactNode };
