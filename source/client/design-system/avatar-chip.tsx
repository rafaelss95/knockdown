import type { ReactNode } from 'react';
import { Avatar, AvatarSize, AvatarTone } from '#source/client/design-system/avatar';
import { Space } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Pill, PillTone } from '#source/client/design-system/pill';
import { Text } from '#source/client/design-system/typography';

export enum AvatarChipTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export function ChipList(props: ChipListProps): ReactNode {
  return (
    <List gap={Space.SMALL} look={ListLook.CHIPS}>
      {props.children}
    </List>
  );
}

export function AvatarChip(props: AvatarChipProps): ReactNode {
  return (
    <ListItem>
      <Pill
        avatar={
          <Avatar
            isDecorative
            size={AvatarSize.TINY}
            text={props.initials}
            tone={avatarTone(props.tone)}
          />
        }
        tone={pillTone(props.tone)}
        tooltip={props.name}
      >
        <Text isReaderOnly>{props.name}</Text>
        {props.label}
      </Pill>
    </ListItem>
  );
}

function avatarTone(tone: AvatarChipTone): AvatarTone {
  switch (tone) {
    case AvatarChipTone.DANGER:
      return AvatarTone.DANGER;
    case AvatarChipTone.NEUTRAL:
      return AvatarTone.NEUTRAL;
    case AvatarChipTone.SUCCESS:
      return AvatarTone.SUCCESS;
  }
}

function pillTone(tone: AvatarChipTone): PillTone {
  switch (tone) {
    case AvatarChipTone.DANGER:
      return PillTone.DANGER;
    case AvatarChipTone.NEUTRAL:
      return PillTone.NEUTRAL;
    case AvatarChipTone.SUCCESS:
      return PillTone.SUCCESS;
  }
}

type ChipListProps = { readonly children: ReactNode };

type AvatarChipProps = {
  readonly initials: string;
  readonly label: string;
  readonly name: string;
  readonly tone: AvatarChipTone;
};
