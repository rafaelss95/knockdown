import type { ReactNode } from 'react';

export function LiveRegion(props: LiveRegionProps): ReactNode {
  return (
    <p aria-live="polite" className="visually-hidden">
      {props.children}
    </p>
  );
}

type LiveRegionProps = {
  children: ReactNode;
};
