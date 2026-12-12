import type { ReactNode } from 'react';
import { Announcement } from '#source/client/design-system/announcement';
import '#source/client/design-system/state-page.css';

export function StatePage(props: StatePageProps): ReactNode {
  const page = <div className="state-page">{props.children}</div>;
  return props.isAnnounced === true ? <Announcement>{page}</Announcement> : page;
}

type StatePageProps = { readonly children: ReactNode; readonly isAnnounced?: boolean | undefined };
