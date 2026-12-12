import type { ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { matchPath, Route, Routes, useLocation } from 'react-router';
import { usePendingWork } from '#source/client/dialog-routing';
import { MissingScreen } from '#source/client/features/common/missing-screen';
import {
  BidsSkeleton,
  DossierSkeleton,
  GroupSimulationSkeleton,
  GroupsSkeleton,
  HomeSkeleton,
  ImportsSkeleton,
  LotSkeleton,
  LotsSkeleton,
  MembersSkeleton,
  NewLotSkeleton,
  OnboardingSkeleton,
  PipelineSkeleton,
  ReadingSkeleton,
} from '#source/client/features/common/screen-skeletons';

const routeSkeletons: readonly RouteSkeleton[] = [
  { path: '/', skeleton: <HomeSkeleton /> },
  { path: '/groups', skeleton: <GroupsSkeleton /> },
  { path: '/groups/:groupId', skeleton: <LotsSkeleton /> },
  { path: '/groups/:groupId/archived', skeleton: <LotsSkeleton /> },
  { path: '/groups/:groupId/bids', skeleton: <BidsSkeleton /> },
  { path: '/groups/:groupId/board', skeleton: <PipelineSkeleton /> },
  { path: '/groups/:groupId/import', skeleton: <ImportsSkeleton /> },
  { path: '/groups/:groupId/opportunities/new', skeleton: <NewLotSkeleton /> },
  { path: '/groups/:groupId/pipeline', skeleton: <PipelineSkeleton /> },
  { path: '/groups/:groupId/settings', skeleton: <MembersSkeleton /> },
  { path: '/onboarding', skeleton: <OnboardingSkeleton /> },
  { path: '/opportunities/:opportunityId', skeleton: <LotSkeleton /> },
  { path: '/opportunities/:opportunityId/dossier', skeleton: <DossierSkeleton /> },
  { path: '/opportunities/:opportunityId/edit', skeleton: <LotSkeleton /> },
  {
    path: '/opportunities/:opportunityId/group-simulation',
    skeleton: <GroupSimulationSkeleton />,
  },
  { path: '/terms', skeleton: <ReadingSkeleton /> },
  { path: '/vocabulary', skeleton: <ReadingSkeleton /> },
];
const ArchivedRedirect = lazy(async () =>
  import('#source/client/features/lots/archived-redirect').then((module) => ({
    default: module.ArchivedRedirect,
  })),
);
const BidsScreen = lazy(async () =>
  import('#source/client/features/bids/bids-screen').then((module) => ({
    default: module.BidsScreen,
  })),
);
const GroupsScreen = lazy(async () =>
  import('#source/client/features/groups/groups-screen').then((module) => ({
    default: module.GroupsScreen,
  })),
);
const HomeScreen = lazy(async () =>
  import('#source/client/features/home/home-screen').then((module) => ({
    default: module.HomeScreen,
  })),
);
const ImportScreen = lazy(async () =>
  import('#source/client/features/imports/imports-screen').then((module) => ({
    default: module.ImportScreen,
  })),
);
const DossierScreen = lazy(async () =>
  import('#source/client/features/lot/dossier-screen').then((module) => ({
    default: module.DossierScreen,
  })),
);
const EditLotRedirect = lazy(async () =>
  import('#source/client/features/lot/edit-lot-redirect').then((module) => ({
    default: module.EditLotRedirect,
  })),
);
const GroupSimulationScreen = lazy(async () =>
  import('#source/client/features/lot/group-simulation-screen').then((module) => ({
    default: module.GroupSimulationScreen,
  })),
);
const LotScreen = lazy(async () =>
  import('#source/client/features/lot/lot-screen').then((module) => ({
    default: module.LotScreen,
  })),
);
const GroupLotsScreen = lazy(async () =>
  import('#source/client/features/lots/lots-screen').then((module) => ({
    default: module.GroupLotsScreen,
  })),
);
const NewLotScreen = lazy(async () =>
  import('#source/client/features/lots/new-lot-screen').then((module) => ({
    default: module.NewLotScreen,
  })),
);
const MembersScreen = lazy(async () =>
  import('#source/client/features/members/members-screen').then((module) => ({
    default: module.MembersScreen,
  })),
);
const OnboardingScreen = lazy(async () =>
  import('#source/client/features/onboarding/onboarding-screen').then((module) => ({
    default: module.OnboardingScreen,
  })),
);
const PipelineRedirect = lazy(async () =>
  import('#source/client/features/pipeline/pipeline-redirect').then((module) => ({
    default: module.PipelineRedirect,
  })),
);
const PipelineScreen = lazy(async () =>
  import('#source/client/features/pipeline/pipeline-screen').then((module) => ({
    default: module.PipelineScreen,
  })),
);
const TermsScreen = lazy(async () =>
  import('#source/client/features/terms/terms-screen').then((module) => ({
    default: module.TermsScreen,
  })),
);
const VocabularyScreen = lazy(async () =>
  import('#source/client/features/vocabulary/vocabulary-screen').then((module) => ({
    default: module.VocabularyScreen,
  })),
);

function LoadingScreen(): ReactNode {
  usePendingWork(true);
  const { pathname } = useLocation();
  const route = routeSkeletons.find((entry) => matchPath(entry.path, pathname) != null) ?? null;
  return route?.skeleton ?? <ReadingSkeleton />;
}

export function ApplicationRoutes(): ReactNode {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route element={<HomeScreen />} path="/" />
        <Route element={<OnboardingScreen />} path="/onboarding" />
        <Route element={<GroupsScreen />} path="/groups" />
        <Route element={<GroupLotsScreen />} path="/groups/:groupId" />
        <Route element={<PipelineScreen />} path="/groups/:groupId/pipeline" />
        <Route element={<PipelineRedirect />} path="/groups/:groupId/board" />
        <Route element={<ArchivedRedirect />} path="/groups/:groupId/archived" />
        <Route element={<BidsScreen />} path="/groups/:groupId/bids" />
        <Route element={<MembersScreen />} path="/groups/:groupId/settings" />
        <Route element={<ImportScreen />} path="/groups/:groupId/import" />
        <Route element={<NewLotScreen />} path="/groups/:groupId/opportunities/new" />
        <Route element={<LotScreen />} path="/opportunities/:opportunityId" />
        <Route element={<EditLotRedirect />} path="/opportunities/:opportunityId/edit" />
        <Route element={<DossierScreen />} path="/opportunities/:opportunityId/dossier" />
        <Route
          element={<GroupSimulationScreen />}
          path="/opportunities/:opportunityId/group-simulation"
        />
        <Route element={<TermsScreen />} path="/terms" />
        <Route element={<VocabularyScreen />} path="/vocabulary" />
        <Route element={<MissingScreen />} path="*" />
      </Routes>
    </Suspense>
  );
}

type RouteSkeleton = {
  path: string;
  skeleton: ReactNode;
};
