import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/link-card.css';

export function LinkCardList(props: LinkCardListProps): ReactNode {
  return <ul className="group-list">{props.children}</ul>;
}

export function LinkCard(props: LinkCardProps): ReactNode {
  return (
    <li>
      <a
        className="group-link"
        data-current={props.isCurrent ? 'true' : undefined}
        href={props.href}
      >
        <props.icon />
        <span className="group-name">
          <Text size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
            {props.label}
          </Text>
        </span>
        {props.badge}
        <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT} weight={TextWeight.SEMIBOLD}>
          {props.actionText}
        </Text>
        <ChevronRightIcon />
      </a>
    </li>
  );
}

type LinkCardListProps = {
  children: ReactNode;
};

type LinkCardProps = {
  actionText: string;
  badge?: ReactNode;
  href: string;
  icon: IconComponent;
  isCurrent: boolean;
  label: string;
};
