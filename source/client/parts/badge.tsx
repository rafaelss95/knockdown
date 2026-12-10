import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { Icon } from '#source/client/parts/icon.tsx';

export enum BadgeTone {
  LOSS = 'loss',
  NEUTRAL = 'neutral',
  PROFIT = 'profit',
  WARNING = 'warning',
}

export function Badge(props: BadgeProps): JSX.Element {
  return (
    <span
      class="badge"
      data-tone={props.tone === BadgeTone.NEUTRAL ? undefined : props.tone}
      data-weight={props.isStrong === true ? 'strong' : undefined}
    >
      <Show when={props.icon}>{(kind) => <Icon kind={kind()} />}</Show>
      {props.children}
    </span>
  );
}

type BadgeProps = {
  children: JSX.Element;
  icon?: IconKind;
  isStrong?: boolean;
  tone: BadgeTone;
};
