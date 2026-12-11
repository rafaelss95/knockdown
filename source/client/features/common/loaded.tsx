import type { ReactNode } from 'react';
import type { LoadedView } from '#source/client/loaded-view.ts';
import { FailurePanel } from '#source/client/features/common/failure-panel.tsx';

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

type LoadedProps<T> = {
  children: (view: T) => ReactNode;
  fallback: ReactNode;
  loaded: LoadedView<T>;
};
