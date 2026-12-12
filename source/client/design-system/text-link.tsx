import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/menu.css';
import '#source/client/design-system/text-link.css';
import type { TextColor } from '#source/client/design-system/tone';
import type { TextSize, TextWeight } from '#source/client/design-system/typography';
import { Text } from '#source/client/design-system/typography';

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <a
      className="inline-link"
      href={props.href}
      onClick={() => props.onFollow?.()}
      rel={props.isExternal === true ? 'noreferrer' : undefined}
      target={props.isExternal === true ? '_blank' : undefined}
    >
      <Text icon={props.icon} size={props.size} tone={props.tone} weight={props.weight}>
        {props.children}
      </Text>
    </a>
  );
}

export function CardLink(props: CardLinkProps): ReactNode {
  return (
    <a className="card-link" data-current={props.isCurrent ? 'true' : undefined} href={props.href}>
      {props.children}
    </a>
  );
}

export function PopoverLink(props: PopoverLinkProps): ReactNode {
  return (
    <a className="menu-item" href={props.href} onClick={() => props.onFollow?.()}>
      <props.icon />
      {props.children}
    </a>
  );
}

type CardLinkProps = { children: ReactNode; href: string; isCurrent: boolean };

type PopoverLinkProps = {
  children: ReactNode;
  href: string;
  icon: IconComponent;
  onFollow?: (() => void) | undefined;
};

type TextLinkProps = {
  children: ReactNode;
  href: string;
  icon?: IconComponent | undefined;
  isExternal?: boolean | undefined;
  onFollow?: (() => void) | undefined;
  size?: TextSize | undefined;
  tone?: TextColor | undefined;
  weight?: TextWeight | undefined;
};
