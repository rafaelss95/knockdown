import type { ReactNode } from 'react';

export function Strip(props: StripProps): ReactNode {
  return <div className="strip">{props.children}</div>;
}

type StripProps = {
  children: ReactNode;
};
