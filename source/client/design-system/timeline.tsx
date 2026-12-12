import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Paragraph, TextSize, TextTone, Time } from '#source/client/design-system/typography';
import '#source/client/design-system/timeline.css';

export function Timeline(props: TimelineProps): ReactNode {
  return <ol className="timeline">{props.children}</ol>;
}

export function TimelineItem(props: TimelineItemProps): ReactNode {
  return (
    <li className="timeline-item">
      <span
        className="timeline-icon"
        data-highlighted={props.isHighlighted === true ? 'true' : undefined}
      >
        <props.icon />
      </span>
      <div className="timeline-text">
        <div className="timeline-title">{props.title}</div>
        {props.detail == null ? null : (
          <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
            {props.detail}
          </Paragraph>
        )}
      </div>
      <div className="timeline-side">
        <Time
          dateTime={props.dateTime}
          isNumeric
          isSingleLine
          size={TextSize.CAPTION}
          tone={TextTone.SOFT}
        >
          {props.momentText}
        </Time>
        {props.actions}
      </div>
    </li>
  );
}

type TimelineProps = {
  children: ReactNode;
};

type TimelineItemProps = {
  actions?: ReactNode;
  dateTime: string;
  detail?: string | null | undefined;
  icon: IconComponent;
  isHighlighted?: boolean | undefined;
  momentText: string;
  title: ReactNode;
};
