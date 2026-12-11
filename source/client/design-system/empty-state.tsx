import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon';
import { Icon } from '#source/client/design-system/icon';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

export enum EmptyTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <section className="empty-state" data-tone={props.tone}>
      <Icon kind={props.icon} />
      <Heading level={HeadingLevel.TWO} size={TextSize.TITLE} weight={TextWeight.BOLD}>
        {props.title}
      </Heading>
      {props.text ? (
        <Paragraph size={TextSize.MEDIUM} tone={TextTone.SOFT}>
          {props.text}
        </Paragraph>
      ) : null}
      {props.children ? <div className="empty-actions">{props.children}</div> : null}
    </section>
  );
}

type EmptyStateProps = {
  children?: ReactNode;
  icon: IconKind;
  text?: string;
  title: string;
  tone: EmptyTone;
};
