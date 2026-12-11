import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Spinner } from '#source/client/design-system/spinner.tsx';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography.tsx';

export function ListSentinel(props: ListSentinelProps): ReactNode {
  return (
    <div aria-busy={props.isLoading} className="list-sentinel" ref={props.sentinel}>
      {props.hasFailed ? (
        <>
          <Status size={TextSize.MEDIUM} weight={TextWeight.MEDIUM}>
            {props.failedText}
          </Status>
          <Button onClick={props.onRetry} size={ButtonSize.SMALL} tone={ButtonTone.SECONDARY}>
            {copy.tryAgain}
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
