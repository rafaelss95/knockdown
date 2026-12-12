import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/empty-state.css';

export enum EmptyTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <section className="empty-state" data-tone={props.tone}>
      <props.icon />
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
  readonly children?: ReactNode;
  readonly icon: IconComponent;
  readonly text?: string;
  readonly title: string;
  readonly tone: EmptyTone;
};
