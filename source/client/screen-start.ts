import { matchPath } from 'react-router';
import { startFunnel, startGroupLots, startGroups } from '#source/client/api/groups';
import { startLot } from '#source/client/api/lots';
import { noop } from '#source/client/design-system/noop';
import { pageSearch } from '#source/client/dialog-routing';

const screens = [
  {
    load: (): Promise<unknown> =>
      Promise.all([
        import('#source/client/features/home/home-screen'),
        import('#source/client/features/lots/lots-screen'),
      ]),
    path: '/',
    read: noop,
  },
  {
    load: (): Promise<unknown> => import('#source/client/features/lots/lots-screen'),
    path: '/groups/:groupId',
    read: (groupId, search): void => {
      startGroupLots(groupId, new URLSearchParams(pageSearch(search)));
    },
  },
  {
    load: (): Promise<unknown> => import('#source/client/features/funnel/funnel-screen'),
    path: '/groups/:groupId/funnel',
    read: startFunnel,
  },
  {
    load: (): Promise<unknown> => import('#source/client/features/lot/lot-screen'),
    path: '/opportunities/:opportunityId',
    read: startLot,
  },
] as const satisfies ReadonlyArray<StartedScreen>;

export function startScreen(pathname: string, search: string): void {
  startGroups();
  for (const screen of screens) {
    const match = matchPath(screen.path, pathname);
    if (match != null) {
      screen.load().catch(reportError);
      screen.read(match.params.groupId ?? match.params.opportunityId ?? '', search);
    }
  }
}

type StartedScreen = {
  load: () => Promise<unknown>;
  path: string;
  read: (identifier: string, search: string) => void;
};
