import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { CardLink } from '#source/client/design-system/text-link';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';

export function LinkCardList(props: LinkCardListProps): ReactNode {
  return (
    <List gap={Space.MEDIUM} look={ListLook.LINKS}>
      {props.children}
    </List>
  );
}

export function LinkCard(props: LinkCardProps): ReactNode {
  return (
    <ListItem>
      <CardLink href={props.href} isCurrent={props.isCurrent}>
        <props.icon />
        <Stack isGrowing>
          <Text size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
            {props.label}
          </Text>
        </Stack>
        {props.badge}
        <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT} weight={TextWeight.SEMIBOLD}>
          {props.actionText}
        </Text>
        <ChevronRightIcon />
      </CardLink>
    </ListItem>
  );
}

type LinkCardListProps = { readonly children: ReactNode };

type LinkCardProps = {
  readonly actionText: string;
  readonly badge?: ReactNode;
  readonly href: string;
  readonly icon: IconComponent;
  readonly isCurrent: boolean;
  readonly label: string;
};
