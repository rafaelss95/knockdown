import type { ReactNode } from 'react';

export function CoverLink(props: CoverLinkProps): ReactNode {
  return (
    <a className="cover-link" href={props.href}>
      <span className="visually-hidden">{props.label}</span>
    </a>
  );
}

type CoverLinkProps = {
  href: string;
  label: string;
};
