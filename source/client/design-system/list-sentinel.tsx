import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { Spinner } from '#source/client/design-system/spinner';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/list-sentinel.css';

export function ListSentinel(props: ListSentinelProps): ReactNode {
  const { isWatching } = props;
  const sentinel = useRef<HTMLDivElement>(null);
  const reach = useLatestCallback(props.onReached);
  useEffect(() => {
    const element = sentinel.current;
    if (element == null || !isWatching || typeof IntersectionObserver !== 'function') {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.unobserve(element);
        reach().catch(reportError);
      }
    });
    observer.observe(element);
    return (): void => {
      observer.unobserve(element);
    };
  }, [isWatching, reach]);
  return (
    <div aria-busy={props.isLoading} className="list-sentinel" ref={sentinel}>
      <Spinner />
      <Status size={TextSize.MEDIUM} weight={TextWeight.MEDIUM}>
        {props.loadingText}
      </Status>
    </div>
  );
}

type ListSentinelProps = {
  isLoading: boolean;
  isWatching: boolean;
  loadingText: string;
  onReached: () => Promise<void>;
};
