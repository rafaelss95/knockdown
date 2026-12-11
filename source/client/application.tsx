import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router';
import { CurrentGroupProvider, useCurrentGroupState } from '#source/client/current-group.ts';
import { ToastProvider } from '#source/client/design-system/toast.tsx';
import { TooltipProvider } from '#source/client/design-system/tooltip.tsx';
import { Shell } from '#source/client/features/shell/shell.tsx';
import { useLinkNavigation } from '#source/client/link-navigation.ts';
import { ApplicationRoutes } from '#source/client/router.tsx';

export function Application(): ReactNode {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <ToastProvider>
            <ApplicationFrame />
          </ToastProvider>
        </TooltipProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}

function ApplicationFrame(): ReactNode {
  const currentGroup = useCurrentGroupState();
  useLinkNavigation();
  return (
    <CurrentGroupProvider value={currentGroup}>
      <Shell>
        <ApplicationRoutes />
      </Shell>
    </CurrentGroupProvider>
  );
}
