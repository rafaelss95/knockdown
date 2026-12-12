import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TextSize, TextTone } from '#source/client/design-system/typography';
import { Text } from '#source/client/design-system/typography';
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
      <Text icon={props.icon} size={props.size} tone={props.tone}>
        {props.children}
      </Text>
    </a>
  );
}

type TextLinkProps = {
  children: ReactNode;
  href: string;
  icon?: IconComponent | undefined;
  isExternal?: boolean | undefined;
  onFollow?: (() => void) | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
};
