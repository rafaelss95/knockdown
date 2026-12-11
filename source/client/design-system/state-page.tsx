import type { ReactNode } from 'react';
import { AlertRegion } from '#source/client/design-system/alert-region';

export function StatePage(props: StatePageProps): ReactNode {
  const page = <div className="state-page">{props.children}</div>;
  return props.isAlert === true ? <AlertRegion>{page}</AlertRegion> : page;
}

type StatePageProps = {
  children: ReactNode;
  isAlert?: boolean | undefined;
};
