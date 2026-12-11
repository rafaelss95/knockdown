import type { ReactNode } from 'react';

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <a className="text-link" href={props.href}>
      {props.children}
    </a>
  );
}

type TextLinkProps = {
  children: ReactNode;
  href: string;
};
