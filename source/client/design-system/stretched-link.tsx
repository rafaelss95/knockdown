import type { ReactNode } from 'react';
import '#source/client/design-system/stretched-link.css';
import '#source/client/design-system/typography.css';

export function StretchedLink(props: StretchedLinkProps): ReactNode {
  return (
    <a className="stretched-link" data-part="stretched-link" href={props.href}>
      <span className="visually-hidden">{props.label}</span>
    </a>
  );
}

type StretchedLinkProps = { href: string; label: string };
