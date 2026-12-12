import type { ReactNode } from 'react';
import { Spinner } from '#source/client/design-system/spinner';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/list-sentinel.css';

export function ListSentinel(props: ListSentinelProps): ReactNode {
  return (
    <div aria-busy={props.isLoading} className="list-sentinel" ref={props.sentinel}>
      <Spinner />
      <Status size={TextSize.MEDIUM} weight={TextWeight.MEDIUM}>
        {props.loadingText}
      </Status>
    </div>
  );
}

type ListSentinelProps = {
  readonly isLoading: boolean;
  readonly loadingText: string;
  readonly sentinel: (element: HTMLElement | null) => void;
};
