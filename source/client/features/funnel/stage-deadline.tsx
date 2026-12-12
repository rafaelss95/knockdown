import type { ReactNode } from 'react';
import type { UpcomingStage } from '#source/domain/sale-terms';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, Time } from '#source/client/design-system/typography';
import { formatCalendarDate } from '#source/client/format';
import { stageLabel } from '#source/client/texts/group-labels';
import { dayCountText, momentText } from '#source/client/texts/sentences';

const SOON_DAY_COUNT = 2;

export function StageDeadline(props: StageDeadlineProps): ReactNode {
  if (props.stage == null) {
    return null;
  }
  return (
    <Paragraph size={TextSize.TINY}>
      <Text tone={Emphasis.SOFT}>{copy.auction.next}</Text>{' '}
      <Time dateTime={dateTimeOf(props.stage)}>
        {stageLabel(props.stage.stageNumber)} ·{' '}
        {momentText(formatCalendarDate(props.stage.startsOn), props.stage.startsAt)}
      </Time>{' '}
      <Badge tone={props.stage.dayCount <= SOON_DAY_COUNT ? Tone.WARNING : Tone.NEUTRAL}>
        {dayCountText(props.stage.dayCount)}
      </Badge>
    </Paragraph>
  );
}

function dateTimeOf(stage: UpcomingStage): string {
  return stage.startsAt == null ? stage.startsOn : `${stage.startsOn}T${stage.startsAt}-03:00`;
}

type StageDeadlineProps = { stage: UpcomingStage | null };
