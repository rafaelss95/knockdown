import { createRouter } from '@solidjs/router';
import { applicationBase } from '#source/client/paths.ts';
import { BidsScreen } from '#source/client/screens/bids.tsx';
import { BoardScreen } from '#source/client/screens/board.tsx';
import { DossierScreen } from '#source/client/screens/dossier.tsx';
import { GroupLotsScreen } from '#source/client/screens/group-lots.tsx';
import { GroupSimulationScreen } from '#source/client/screens/group-simulation.tsx';
import { GroupsScreen } from '#source/client/screens/groups.tsx';
import { HomeScreen } from '#source/client/screens/home.tsx';
import { ImportScreen } from '#source/client/screens/import.tsx';
import { LotScreen } from '#source/client/screens/lot.tsx';
import { MembersScreen } from '#source/client/screens/members.tsx';
import { MissingScreen } from '#source/client/screens/missing.tsx';
import { NewLotScreen } from '#source/client/screens/new-lot.tsx';
import { OnboardingScreen } from '#source/client/screens/onboarding.tsx';
import { ShowcaseScreen } from '#source/client/screens/showcase.tsx';

export const Router = createRouter({
  base: applicationBase(),
  routes: [
    { component: HomeScreen, path: '/' },
    { component: OnboardingScreen, path: '/onboarding' },
    { component: GroupsScreen, path: '/groups' },
    { component: GroupLotsScreen, path: '/groups/:groupId' },
    { component: BoardScreen, path: '/groups/:groupId/board' },
    { component: ShowcaseScreen, path: '/groups/:groupId/showcase' },
    { component: BidsScreen, path: '/groups/:groupId/bids' },
    { component: MembersScreen, path: '/groups/:groupId/settings' },
    { component: ImportScreen, path: '/groups/:groupId/import' },
    { component: NewLotScreen, path: '/groups/:groupId/opportunities/new' },
    { component: LotScreen, path: '/opportunities/:opportunityId' },
    { component: DossierScreen, path: '/opportunities/:opportunityId/dossier' },
    {
      component: GroupSimulationScreen,
      path: '/opportunities/:opportunityId/group-simulation',
    },
    { component: MissingScreen, path: '*404' },
  ],
});
