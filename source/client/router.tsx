import type { ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { matchPath, Route, Routes, useLocation } from 'react-router';
import type { SkeletonShape } from '#source/client/design-system/skeleton';
import type { RouteShape } from '#source/client/features/common/route-skeleton';
import { SkeletonSection, SkeletonVariant } from '#source/client/design-system/skeleton';
import { usePendingWork } from '#source/client/dialog-routing';
import { ListScreen } from '#source/client/features/common/list-screen';
import { MissingScreen } from '#source/client/features/common/missing-screen';
import { RouteShapeContext, RouteSkeleton } from '#source/client/features/common/route-skeleton';

const formShape: SkeletonShape = { columnCount: 2, rowCount: 6, variant: SkeletonVariant.FORM };
const lotShape: SkeletonShape = {
  columnCount: 3,
  hasActions: true,
  hasBreadcrumb: true,
  hasDetails: true,
  hasSubtitle: false,
  rowCount: 4,
  sections: [SkeletonSection.TABS],
  variant: SkeletonVariant.COLUMNS,
};
const lotsShape: SkeletonShape = {
  columnCount: 5,
  rowCount: 6,
  sections: [SkeletonSection.PANEL, SkeletonSection.TOOLBAR],
  variant: SkeletonVariant.TABLE,
};
const pipelineShape: SkeletonShape = {
  columnCount: 4,
  rowCount: 4,
  variant: SkeletonVariant.TABLE,
};
const readingShape: SkeletonShape = { columnCount: 1, rowCount: 6, variant: SkeletonVariant.FORM };
const routeShapes: readonly RouteShape[] = [
  { path: '/', shape: { columnCount: 4, rowCount: 5, variant: SkeletonVariant.TABLE } },
  { path: '/groups', shape: { columnCount: 1, rowCount: 3, variant: SkeletonVariant.TABLE } },
  { listScreen: ListScreen.LOTS, path: '/groups/:groupId', shape: lotsShape },
  { listScreen: ListScreen.LOTS, path: '/groups/:groupId/archived', shape: lotsShape },
  {
    listScreen: ListScreen.BIDS,
    path: '/groups/:groupId/bids',
    shape: { columnCount: 6, rowCount: 5, variant: SkeletonVariant.TABLE },
  },
  { path: '/groups/:groupId/board', shape: pipelineShape },
  {
    path: '/groups/:groupId/import',
    shape: { columnCount: 4, rowCount: 4, variant: SkeletonVariant.TABLE },
  },
  { path: '/groups/:groupId/opportunities/new', shape: formShape },
  { path: '/groups/:groupId/pipeline', shape: pipelineShape },
  { path: '/groups/:groupId/settings', shape: formShape },
  { path: '/onboarding', shape: { columnCount: 3, rowCount: 3, variant: SkeletonVariant.FORM } },
  { path: '/opportunities/:opportunityId', shape: lotShape },
  { path: '/opportunities/:opportunityId/dossier', shape: formShape },
  { path: '/opportunities/:opportunityId/edit', shape: lotShape },
  {
    path: '/opportunities/:opportunityId/group-simulation',
    shape: { columnCount: 2, rowCount: 4, variant: SkeletonVariant.FORM },
  },
  { path: '/terms', shape: readingShape },
  { path: '/vocabulary', shape: readingShape },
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
  return <RouteSkeleton />;
}

export function ApplicationRoutes(): ReactNode {
  const { pathname } = useLocation();
  const route = routeShapes.find((entry) => matchPath(entry.path, pathname) != null) ?? null;
  return (
    <RouteShapeContext value={route}>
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
    </RouteShapeContext>
  );
}
