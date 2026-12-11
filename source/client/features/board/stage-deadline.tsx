import type { ReactNode } from 'react';
import type { UpcomingStage } from '#source/domain/sale-terms.ts';
import { copy, dayCountText, momentText, stageLabel } from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  Time,
} from '#source/client/design-system/typography.tsx';
import { formatCalendarDate } from '#source/client/format.ts';

const SOON_DAY_COUNT = 2;

export function StageDeadline(props: StageDeadlineProps): ReactNode {
  if (props.stage == null) {
    return null;
  }
  return (
    <Paragraph size={TextSize.TINY}>
      <Text tone={TextTone.SOFT}>{copy.nextAuction}</Text>{' '}
      <Time dateTime={dateTimeOf(props.stage)}>
        {stageLabel(props.stage.stageNumber)} ·{' '}
        {momentText(formatCalendarDate(props.stage.startsOn), props.stage.startsAt)}
      </Time>{' '}
      <Badge tone={props.stage.dayCount <= SOON_DAY_COUNT ? BadgeTone.WARNING : BadgeTone.NEUTRAL}>
        {dayCountText(props.stage.dayCount)}
      </Badge>
    </Paragraph>
  );
}

function dateTimeOf(stage: UpcomingStage): string {
  return stage.startsAt == null ? stage.startsOn : `${stage.startsOn}T${stage.startsAt}-03:00`;
}

type StageDeadlineProps = {
  stage: UpcomingStage | null;
};
