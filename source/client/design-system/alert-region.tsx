import type { ReactNode } from 'react';

export function AlertRegion(props: AlertRegionProps): ReactNode {
  return (
    <div className="alert-region" role="alert">
      {props.children}
    </div>
  );
}

type AlertRegionProps = {
  children: ReactNode;
};
