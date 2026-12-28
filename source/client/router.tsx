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
const funnelShape: SkeletonShape = { columnCount: 4, rowCount: 4, variant: SkeletonVariant.TABLE };
const readingShape: SkeletonShape = { columnCount: 1, rowCount: 6, variant: SkeletonVariant.FORM };
const routeShapes = [
  { path: '/', shape: { columnCount: 4, rowCount: 5, variant: SkeletonVariant.TABLE } },
  { path: '/groups', shape: { columnCount: 1, rowCount: 3, variant: SkeletonVariant.TABLE } },
  { listScreen: ListScreen.LOTS, path: '/groups/:groupId', shape: lotsShape },
  { listScreen: ListScreen.LOTS, path: '/groups/:groupId/archived', shape: lotsShape },
  {
    listScreen: ListScreen.BIDS,
    path: '/groups/:groupId/bids',
    shape: { columnCount: 6, rowCount: 5, variant: SkeletonVariant.TABLE },
  },
  {
    path: '/groups/:groupId/import',
    shape: { columnCount: 4, rowCount: 4, variant: SkeletonVariant.TABLE },
  },
  { path: '/groups/:groupId/funnel', shape: funnelShape },
  { path: '/groups/:groupId/settings', shape: formShape },
  { path: '/onboarding', shape: { columnCount: 3, rowCount: 3, variant: SkeletonVariant.FORM } },
  { path: '/opportunities/:opportunityId', shape: lotShape },
  { path: '/opportunities/:opportunityId/dossier', shape: formShape },
  { path: '/opportunities/:opportunityId/edit', shape: lotShape },
  {
    path: '/opportunities/:opportunityId/group-simulation',
    shape: { columnCount: 2, rowCount: 4, variant: SkeletonVariant.FORM },
  },
  { path: '/access', shape: { columnCount: 4, rowCount: 4, variant: SkeletonVariant.TABLE } },
  { path: '/account/delete', shape: readingShape },
  { path: '/terms', shape: readingShape },
  { path: '/vocabulary', shape: readingShape },
] as const satisfies ReadonlyArray<RouteShape>;
const AccessScreen = lazy(async () => {
  const { AccessScreen: shown } = await import('#source/client/features/access/access-screen');
  return { default: shown };
});
const ArchivedRedirect = lazy(async () => {
  const { ArchivedRedirect: shown } =
    await import('#source/client/features/lots/archived-redirect');
  return { default: shown };
});
const BidsScreen = lazy(async () => {
  const { BidsScreen: shown } = await import('#source/client/features/bids/bids-screen');
  return { default: shown };
});
const GroupsScreen = lazy(async () => {
  const { GroupsScreen: shown } = await import('#source/client/features/groups/groups-screen');
  return { default: shown };
});
const HomeScreen = lazy(async () => {
  const { HomeScreen: shown } = await import('#source/client/features/home/home-screen');
  return { default: shown };
});
const ImportScreen = lazy(async () => {
  const { ImportScreen: shown } = await import('#source/client/features/imports/imports-screen');
  return { default: shown };
});
const DossierScreen = lazy(async () => {
  const { DossierScreen: shown } = await import('#source/client/features/lot/dossier-screen');
  return { default: shown };
});
const EditLotRedirect = lazy(async () => {
  const { EditLotRedirect: shown } = await import('#source/client/features/lot/edit-lot-redirect');
  return { default: shown };
});
const GroupSimulationScreen = lazy(async () => {
  const { GroupSimulationScreen: shown } =
    await import('#source/client/features/lot/group-simulation-screen');
  return { default: shown };
});
const LotScreen = lazy(async () => {
  const { LotScreen: shown } = await import('#source/client/features/lot/lot-screen');
  return { default: shown };
});
const GroupLotsScreen = lazy(async () => {
  const { GroupLotsScreen: shown } = await import('#source/client/features/lots/lots-screen');
  return { default: shown };
});
const MembersScreen = lazy(async () => {
  const { MembersScreen: shown } = await import('#source/client/features/members/members-screen');
  return { default: shown };
});
const OnboardingScreen = lazy(async () => {
  const { OnboardingScreen: shown } =
    await import('#source/client/features/onboarding/onboarding-screen');
  return { default: shown };
});
const FunnelScreen = lazy(async () => {
  const { FunnelScreen: shown } = await import('#source/client/features/funnel/funnel-screen');
  return { default: shown };
});
const AccountDeletionScreen = lazy(async () => {
  const { AccountDeletionScreen: shown } =
    await import('#source/client/features/account/account-deletion-screen');
  return { default: shown };
});
const TermsScreen = lazy(async () => {
  const { TermsScreen: shown } = await import('#source/client/features/terms/terms-screen');
  return { default: shown };
});
const VocabularyScreen = lazy(async () => {
  const { VocabularyScreen: shown } =
    await import('#source/client/features/vocabulary/vocabulary-screen');
  return { default: shown };
});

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
          <Route element={<FunnelScreen />} path="/groups/:groupId/funnel" />
          <Route element={<ArchivedRedirect />} path="/groups/:groupId/archived" />
          <Route element={<BidsScreen />} path="/groups/:groupId/bids" />
          <Route element={<MembersScreen />} path="/groups/:groupId/settings" />
          <Route element={<ImportScreen />} path="/groups/:groupId/import" />
          <Route element={<LotScreen />} path="/opportunities/:opportunityId" />
          <Route element={<EditLotRedirect />} path="/opportunities/:opportunityId/edit" />
          <Route element={<DossierScreen />} path="/opportunities/:opportunityId/dossier" />
          <Route
            element={<GroupSimulationScreen />}
            path="/opportunities/:opportunityId/group-simulation"
          />
          <Route element={<AccessScreen />} path="/access" />
          <Route element={<AccountDeletionScreen />} path="/account/delete" />
          <Route element={<TermsScreen />} path="/terms" />
          <Route element={<VocabularyScreen />} path="/vocabulary" />
          <Route element={<MissingScreen />} path="*" />
        </Routes>
      </Suspense>
    </RouteShapeContext>
  );
}
