import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router';
import {
  CurrentGroupProvider,
  ShowGroupProvider,
  useCurrentGroupState,
} from '#source/client/current-group';
import { ToastProvider } from '#source/client/design-system/toast';
import { DialogRouting } from '#source/client/dialog-routing';
import { Shell } from '#source/client/features/shell/shell';
import { useLinkNavigation } from '#source/client/link-navigation';
import { ApplicationRoutes } from '#source/client/router';

export function Application(): ReactNode {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ApplicationFrame />
        </ToastProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}

function ApplicationFrame(): ReactNode {
  return (
    <DialogRouting>
      <LinkNavigation />
      <CurrentGroupScope>
        <Shell>
          <ApplicationRoutes />
        </Shell>
      </CurrentGroupScope>
    </DialogRouting>
  );
}

function LinkNavigation(): ReactNode {
  useLinkNavigation();
  return null;
}

function CurrentGroupScope(props: CurrentGroupScopeProps): ReactNode {
  const { groupId, show } = useCurrentGroupState();
  return (
    <ShowGroupProvider value={show}>
      <CurrentGroupProvider value={groupId}>{props.children}</CurrentGroupProvider>
    </ShowGroupProvider>
  );
}

type CurrentGroupScopeProps = { children: ReactNode };
