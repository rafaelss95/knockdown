import type { ReactNode } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Space } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Pill } from '#source/client/design-system/pill';
import { Text } from '#source/client/design-system/typography';

export function ChipList(props: ChipListProps): ReactNode {
  return (
    <List.Root gap={Space.SMALL} look={ListLook.CHIPS}>
      {props.children}
    </List.Root>
  );
}

export function AvatarChip(props: AvatarChipProps): ReactNode {
  return (
    <List.Item>
      <Pill
        avatar={
          <Avatar isDecorative size={AvatarSize.TINY} text={props.initials} tone={props.tone} />
        }
        tone={props.tone}
        tooltip={props.name}
      >
        <Text isReaderOnly>{props.name}</Text>
        {props.label}
      </Pill>
    </List.Item>
  );
}

type ChipListProps = { children: ReactNode };

type AvatarChipProps = { initials: string; label: string; name: string; tone: Tone };
