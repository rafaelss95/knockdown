import type { ReactNode } from 'react';
import { Announcement } from '#source/client/design-system/announcement';

export function StatePage(props: StatePageProps): ReactNode {
  const page = <div className="state-page">{props.children}</div>;
  return props.isAnnounced === true ? <Announcement>{page}</Announcement> : page;
}

type StatePageProps = {
  children: ReactNode;
  isAnnounced?: boolean | undefined;
};
