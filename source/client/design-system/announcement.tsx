import type { ReactNode } from 'react';

export function Announcement(props: AnnouncementProps): ReactNode {
  return (
    <div className="announcement" role="alert">
      {props.children}
    </div>
  );
}

type AnnouncementProps = {
  children: ReactNode;
};
