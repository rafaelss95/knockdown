import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Icon, IconKind as Icons } from '#source/client/design-system/icon.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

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
        <Icon kind={props.icon} />
        <span className="group-name">
          <Text size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
            {props.label}
          </Text>
        </span>
        {props.badge}
        <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT} weight={TextWeight.SEMIBOLD}>
          {props.actionText}
        </Text>
        <Icon kind={Icons.CHEVRON_RIGHT} />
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
  icon: IconKind;
  isCurrent: boolean;
  label: string;
};
