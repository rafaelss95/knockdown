import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarSize, AvatarTone } from '#source/client/design-system/avatar';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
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
        size={AvatarSize.MEDIUM}
        tone={props.isHighlighted === true ? AvatarTone.HIGHLIGHTED : AvatarTone.MUTED}
      />
      <Stack gap={Space.XXSMALL} isGrowing>
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.XSMALL} isWrapped>
          <Text size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
            {props.title}
          </Text>
          {props.titleLink == null ? null : <Text size={TextSize.BODY}>{props.titleLink}</Text>}
        </Stack>
        {props.detail == null ? null : (
          <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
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
          tone={TextTone.SOFT}
        >
          {props.momentText}
        </Time>
        {props.actions}
      </Stack>
    </ListItem>
  );
}

type TimelineProps = { readonly children: ReactNode };

type TimelineItemProps = {
  readonly actions?: ReactNode;
  readonly dateTime: string;
  readonly detail?: string | null | undefined;
  readonly icon: IconComponent;
  readonly isHighlighted?: boolean | undefined;
  readonly momentText: string;
  readonly title: string;
  readonly titleLink?: ReactNode;
};
