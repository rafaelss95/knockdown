import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { Icon } from '#source/client/parts/icon.tsx';

export function EmptyState(props: EmptyStateProps): JSX.Element {
  return (
    <section class="empty-state" data-tone={props.tone}>
      <Icon kind={props.icon} />
      <h2 class="empty-title">{props.title}</h2>
      <Show when={props.text}>{(text) => <p class="empty-text">{text()}</p>}</Show>
      <Show when={props.children}>
        <div class="empty-actions">{props.children}</div>
      </Show>
    </section>
  );
}

export enum EmptyTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

type EmptyStateProps = {
  children?: JSX.Element;
  icon: IconKind;
  text?: string;
  title: string;
  tone: EmptyTone;
};
