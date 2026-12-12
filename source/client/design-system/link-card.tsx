import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { CardLink } from '#source/client/design-system/text-link';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function LinkCardList(props: LinkCardListProps): ReactNode {
  return (
    <List.Root gap={Space.MEDIUM} look={ListLook.LINKS}>
      {props.children}
    </List.Root>
  );
}

export function LinkCard(props: LinkCardProps): ReactNode {
  return (
    <List.Item>
      <CardLink href={props.href} isCurrent={props.isCurrent}>
        <props.icon />
        <Stack isGrowing>
          <Text size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
            {props.label}
          </Text>
        </Stack>
        {props.badge}
        <Text isSingleLine size={TextSize.BODY} tone={Emphasis.SOFT} weight={TextWeight.SEMIBOLD}>
          {props.actionText}
        </Text>
        <ChevronRightIcon />
      </CardLink>
    </List.Item>
  );
}

type LinkCardListProps = { children: ReactNode };

type LinkCardProps = {
  actionText: string;
  badge?: ReactNode;
  href: string;
  icon: IconComponent;
  isCurrent: boolean;
  label: string;
};
