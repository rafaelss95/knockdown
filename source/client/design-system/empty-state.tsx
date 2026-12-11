import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <section className="empty-state" data-tone={props.tone}>
      <Icon kind={props.icon} />
      <h2 className="empty-title">{props.title}</h2>
      {props.text ? <p className="empty-text">{props.text}</p> : null}
      {props.children ? <div className="empty-actions">{props.children}</div> : null}
    </section>
  );
}

export enum EmptyTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

type EmptyStateProps = {
  children?: ReactNode;
  icon: IconKind;
  text?: string;
  title: string;
  tone: EmptyTone;
};
