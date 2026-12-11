import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router';
import { CurrentGroupProvider, useCurrentGroupState } from '#source/client/current-group';
import { provideDesignText } from '#source/client/design-system/design-text';
import { ToastProvider } from '#source/client/design-system/toast';
import { TooltipProvider } from '#source/client/design-system/tooltip';
import { DialogRouting } from '#source/client/dialog-routing';
import { applicationDesignText } from '#source/client/features/common/design-text';
import { Shell } from '#source/client/features/shell/shell';
import { useLinkNavigation } from '#source/client/link-navigation';
import { ApplicationRoutes } from '#source/client/router';

provideDesignText(applicationDesignText);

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
    <DialogRouting>
      <CurrentGroupProvider value={currentGroup}>
        <Shell>
          <ApplicationRoutes />
        </Shell>
      </CurrentGroupProvider>
    </DialogRouting>
  );
}
