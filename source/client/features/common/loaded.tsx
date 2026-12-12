import type { ReactNode } from 'react';
import type { LoadedView } from '#source/client/loaded-view';
import { FailurePanel } from '#source/client/features/common/failure-panel';
import { RouteSkeleton } from '#source/client/features/common/route-skeleton';
import { useShapeRecording } from '#source/client/features/common/shape-recording';

export function Loaded<T>(props: LoadedProps<T>): ReactNode {
  const handleRetry = props.loaded.reload;
  if (props.loaded.error != null) {
    return <FailurePanel error={props.loaded.error} onRetry={handleRetry} />;
  }
  if (props.loaded.view == null) {
    return props.fallback;
  }
  return props.children(props.loaded.view);
}

export function LoadedScreen<T>(props: LoadedScreenProps<T>): ReactNode {
  useShapeRecording(props.loaded.error == null ? props.loaded.view : null);
  return (
    <Loaded fallback={<RouteSkeleton />} loaded={props.loaded}>
      {props.children}
    </Loaded>
  );
}

type LoadedProps<T> = {
  readonly children: (view: T) => ReactNode;
  readonly fallback: ReactNode;
  readonly loaded: LoadedView<T>;
};

type LoadedScreenProps<T> = {
  readonly children: (view: T) => ReactNode;
  readonly loaded: LoadedView<T>;
};
