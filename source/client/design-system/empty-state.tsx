import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/empty-state.css';
import type { Tone } from '#source/client/design-system/tone';
import { Emphasis } from '#source/client/design-system/tone';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <section className="empty-state" data-tone={props.tone}>
      <props.icon />
      <Heading level={HeadingLevel.TWO} size={TextSize.TITLE} weight={TextWeight.BOLD}>
        {props.title}
      </Heading>
      {props.text != null && props.text.length > 0 ? (
        <Paragraph size={TextSize.MEDIUM} tone={Emphasis.SOFT}>
          {props.text}
        </Paragraph>
      ) : null}
      {props.children == null ? null : <div className="empty-actions">{props.children}</div>}
    </section>
  );
}

type EmptyStateProps = {
  children?: ReactNode;
  icon: IconComponent;
  text?: string;
  title: string;
  tone?: Tone.DANGER | undefined;
};
