import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router';
import {
  CurrentGroupProvider,
  ShowGroupProvider,
  useCurrentGroupState,
} from '#source/client/current-group';
import { ToastProvider } from '#source/client/design-system/toast';
import { Shell } from '#source/client/features/shell/shell';
import { useLinkNavigation } from '#source/client/link-navigation';
import { ApplicationRoutes } from '#source/client/router';
import { WindowRouting } from '#source/client/window-routing';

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
    <WindowRouting>
      <LinkNavigation />
      <CurrentGroupScope>
        <Shell>
          <ApplicationRoutes />
        </Shell>
      </CurrentGroupScope>
    </WindowRouting>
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
