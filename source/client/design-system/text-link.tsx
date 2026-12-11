import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import type { TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { Text } from '#source/client/design-system/typography.tsx';

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <a
      className="inline-link"
      href={props.href}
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
  icon?: IconKind | undefined;
  isExternal?: boolean | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
};
