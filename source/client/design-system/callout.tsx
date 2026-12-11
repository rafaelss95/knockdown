import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography.tsx';

export enum CalloutTone {
  DANGER = 'danger',
  WARNING = 'warning',
}

export function Callout(props: CalloutProps): ReactNode {
  return (
    <div
      className="callout"
      data-tone={props.tone === CalloutTone.DANGER ? CalloutTone.DANGER : undefined}
      role={props.isAlert === true ? 'alert' : undefined}
    >
      {props.icon == null ? null : <Icon kind={props.icon} />}
      {props.title == null ? null : (
        <Text isSingleLine size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
          {props.title}
        </Text>
      )}
      <Text size={TextSize.BODY}>{props.children}</Text>
      {props.action}
    </div>
  );
}

type CalloutProps = {
  action?: ReactNode;
  children: ReactNode;
  icon?: IconKind | undefined;
  isAlert?: boolean | undefined;
  title?: string | undefined;
  tone: CalloutTone;
};
