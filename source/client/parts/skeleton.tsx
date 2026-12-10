import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import { copy } from '#source/client/copy.ts';

export enum SkeletonVariant {
  FORM = 'form',
  TABLE = 'table',
}

export function ScreenSkeleton(props: ScreenSkeletonProps): JSX.Element {
  const rows = (): readonly number[] => Array.from({ length: props.rowCount }, (_, index) => index);
  const columns = (): readonly number[] =>
    Array.from({ length: props.columnCount }, (_, index) => index);
  return (
    <div aria-busy="true" aria-label={copy.loading} class="skeleton" role="status">
      <div class="skeleton-header">
        <span class="skeleton-bar" data-size="title" />
        <span class="skeleton-bar" data-size="line" />
      </div>
      <div class="skeleton-body" data-variant={props.variant}>
        <For each={rows()}>
          {() => (
            <div class="skeleton-item">
              <span class="skeleton-bar" data-size="media" />
              <For each={columns()}>{() => <span class="skeleton-bar" />}</For>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

type ScreenSkeletonProps = {
  columnCount: number;
  rowCount: number;
  variant: SkeletonVariant;
};
