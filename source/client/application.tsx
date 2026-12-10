import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router';
import { CurrentGroupProvider, useCurrentGroupState } from '#source/client/current-group.ts';
import { useLinkNavigation } from '#source/client/link-navigation.ts';
import { ApplicationRoutes } from '#source/client/router.tsx';
import { Shell } from '#source/client/shell.tsx';

export function Application(): ReactNode {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <ApplicationFrame />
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
