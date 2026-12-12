import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import { Text } from '#source/client/design-system/typography';
import '#source/client/design-system/menu.css';
import '#source/client/design-system/text-link.css';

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

type CardLinkProps = {
  readonly children: ReactNode;
  readonly href: string;
  readonly isCurrent: boolean;
};

type PopoverLinkProps = {
  readonly children: ReactNode;
  readonly href: string;
  readonly icon: IconComponent;
  readonly onFollow?: (() => void) | undefined;
};

type TextLinkProps = {
  readonly children: ReactNode;
  readonly href: string;
  readonly icon?: IconComponent | undefined;
  readonly isExternal?: boolean | undefined;
  readonly onFollow?: (() => void) | undefined;
  readonly size?: TextSize | undefined;
  readonly tone?: TextTone | undefined;
  readonly weight?: TextWeight | undefined;
};
