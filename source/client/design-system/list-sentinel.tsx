import type { ReactNode } from 'react';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Spinner } from '#source/client/design-system/spinner';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/list-sentinel.css';

export function ListSentinel(props: ListSentinelProps): ReactNode {
  return (
    <div aria-busy={props.isLoading} className="list-sentinel" ref={props.sentinel}>
      {props.hasFailed ? (
        <>
          <Status size={TextSize.MEDIUM} weight={TextWeight.MEDIUM}>
            {props.failedText}
          </Status>
          <Button onClick={props.onRetry} size={ButtonSize.SMALL} tone={ButtonTone.SECONDARY}>
            {designText().tryAgain}
          </Button>
        </>
      ) : (
        <>
          <Spinner />
          <Status size={TextSize.MEDIUM} weight={TextWeight.MEDIUM}>
            {props.loadingText}
          </Status>
        </>
      )}
    </div>
  );
}

type ListSentinelProps = {
  failedText: string;
  hasFailed: boolean;
  isLoading: boolean;
  loadingText: string;
  onRetry: () => void;
  sentinel: (element: HTMLElement | null) => void;
};
