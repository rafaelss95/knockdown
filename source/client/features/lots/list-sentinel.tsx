import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';

export function ListSentinel(props: ListSentinelProps): ReactNode {
  return (
    <div aria-busy={props.isLoading} className="list-sentinel" ref={props.sentinel}>
      {props.hasFailed ? (
        <>
          <output>{copy.loadingMoreLotsFailed}</output>
          <Button onClick={props.onRetry} size={ButtonSize.SMALL} tone={ButtonTone.SECONDARY}>
            {copy.tryAgain}
          </Button>
        </>
      ) : (
        <>
          <span className="list-spinner" />
          <output>{copy.loadingMoreLots}</output>
        </>
      )}
    </div>
  );
}

type ListSentinelProps = {
  hasFailed: boolean;
  isLoading: boolean;
  onRetry: () => void;
  sentinel: (element: HTMLElement | null) => void;
};
