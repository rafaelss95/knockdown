import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarLook, AvatarSize } from '#source/client/design-system/avatar';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Emphasis } from '#source/client/design-system/tone';
import {
  Paragraph,
  Text,
  TextSize,
  TextWeight,
  Time,
} from '#source/client/design-system/typography';

export function Timeline(props: TimelineProps): ReactNode {
  return (
    <List gap={Space.NONE} look={ListLook.TIMELINE}>
      {props.children}
    </List>
  );
}

export function TimelineItem(props: TimelineItemProps): ReactNode {
  return (
    <ListItem>
      <Avatar
        icon={props.icon}
        isDecorative
        look={props.isHighlighted === true ? AvatarLook.HIGHLIGHTED : AvatarLook.MUTED}
        size={AvatarSize.MEDIUM}
      />
      <Stack gap={Space.XXSMALL} isGrowing>
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.XSMALL} isWrapped>
          <Text size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
            {props.title}
          </Text>
          {props.titleLink == null ? null : <Text size={TextSize.BODY}>{props.titleLink}</Text>}
        </Stack>
        {props.detail == null ? null : (
          <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
            {props.detail}
          </Paragraph>
        )}
      </Stack>
      <Stack align={Alignment.END} gap={Space.SMALL}>
        <Time
          dateTime={props.dateTime}
          isNumeric
          isSingleLine
          size={TextSize.CAPTION}
          tone={Emphasis.SOFT}
        >
          {props.momentText}
        </Time>
        {props.actions}
      </Stack>
    </ListItem>
  );
}

type TimelineProps = { children: ReactNode };

type TimelineItemProps = {
  actions?: ReactNode;
  dateTime: string;
  detail?: string | null | undefined;
  icon: IconComponent;
  isHighlighted?: boolean | undefined;
  momentText: string;
  title: string;
  titleLink?: ReactNode;
};
