import type { ReactNode } from 'react';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/avatar-chip.css';
import '#source/client/design-system/typography.css';

export enum AvatarChipTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export function ChipList(props: ChipListProps): ReactNode {
  return <ul className="chip-list">{props.children}</ul>;
}

export function AvatarChip(props: AvatarChipProps): ReactNode {
  return (
    <Tooltip label={props.name}>
      <li className="avatar-chip" data-tone={props.tone}>
        <span aria-hidden="true" className="avatar-chip-initials">
          {props.initials}
        </span>
        <span className="visually-hidden">{props.name}</span>
        {props.label}
      </li>
    </Tooltip>
  );
}

type ChipListProps = {
  children: ReactNode;
};

type AvatarChipProps = {
  initials: string;
  label: string;
  name: string;
  tone: AvatarChipTone;
};
