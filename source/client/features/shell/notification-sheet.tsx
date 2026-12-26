import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { NotificationsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { Button, ButtonLook, ButtonSize } from '#source/client/design-system/button';
import { Sheet } from '#source/client/design-system/dialog';

const NotificationList = lazy(async () => {
  const { NotificationList: shown } =
    await import('#source/client/features/shell/notification-list');
  return { default: shown };
});

export function NotificationSheet(props: NotificationSheetProps): ReactNode {
  return (
    <Sheet
      headAction={
        props.unreadCount === 0 ? null : (
          <Button look={ButtonLook.TEXT} onClick={props.onReadAll} size={ButtonSize.SMALL}>
            {copy.notification.markAllRead}
          </Button>
        )
      }
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      route={props.route}
      title={copy.notification.title}
    >
      <NotificationList
        entries={props.view?.entries ?? []}
        hasMore={props.view?.hasMore ?? false}
        key={props.readRound}
        onView={props.onView}
      />
    </Sheet>
  );
}

type NotificationSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onReadAll: () => Promise<void>;
  onView: (view: NotificationsView) => void;
  readRound: number;
  route: string;
  unreadCount: number;
  view: NotificationsView | null;
};
