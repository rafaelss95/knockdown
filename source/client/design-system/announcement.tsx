import type { ReactNode } from 'react';
import '#source/client/design-system/announcement.css';

export function Announcement(props: AnnouncementProps): ReactNode {
  return (
    <div className="announcement" role="alert">
      {props.children}
    </div>
  );
}

type AnnouncementProps = { readonly children: ReactNode };
