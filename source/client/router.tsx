import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { ArchivedScreen } from '#source/client/features/archived/archived-screen.tsx';
import { BidsScreen } from '#source/client/features/bids/bids-screen.tsx';
import { MissingScreen } from '#source/client/features/common/missing-screen.tsx';
import { GroupsScreen } from '#source/client/features/groups/groups-screen.tsx';
import { HomeScreen } from '#source/client/features/home/home-screen.tsx';
import { ImportScreen } from '#source/client/features/imports/imports-screen.tsx';
import { DossierScreen } from '#source/client/features/lot/dossier-screen.tsx';
import { EditLotScreen } from '#source/client/features/lot/edit-lot-screen.tsx';
import { GroupSimulationScreen } from '#source/client/features/lot/group-simulation-screen.tsx';
import { LotScreen } from '#source/client/features/lot/lot-screen.tsx';
import { GroupLotsScreen } from '#source/client/features/lots/lots-screen.tsx';
import { NewLotScreen } from '#source/client/features/lots/new-lot-screen.tsx';
import { MembersScreen } from '#source/client/features/members/members-screen.tsx';
import { OnboardingScreen } from '#source/client/features/onboarding/onboarding-screen.tsx';
import { PipelineRedirect } from '#source/client/features/pipeline/pipeline-redirect.tsx';
import { PipelineScreen } from '#source/client/features/pipeline/pipeline-screen.tsx';
import { TermsScreen } from '#source/client/features/terms/terms-screen.tsx';
import { VocabularyScreen } from '#source/client/features/vocabulary/vocabulary-screen.tsx';

export function ApplicationRoutes(): ReactNode {
  return (
    <Routes>
      <Route element={<HomeScreen />} path="/" />
      <Route element={<OnboardingScreen />} path="/onboarding" />
      <Route element={<GroupsScreen />} path="/groups" />
      <Route element={<GroupLotsScreen />} path="/groups/:groupId" />
      <Route element={<PipelineScreen />} path="/groups/:groupId/pipeline" />
      <Route element={<PipelineRedirect />} path="/groups/:groupId/board" />
      <Route element={<ArchivedScreen />} path="/groups/:groupId/archived" />
      <Route element={<BidsScreen />} path="/groups/:groupId/bids" />
      <Route element={<MembersScreen />} path="/groups/:groupId/settings" />
      <Route element={<ImportScreen />} path="/groups/:groupId/import" />
      <Route element={<NewLotScreen />} path="/groups/:groupId/opportunities/new" />
      <Route element={<LotScreen />} path="/opportunities/:opportunityId" />
      <Route element={<DossierScreen />} path="/opportunities/:opportunityId/dossier" />
      <Route element={<EditLotScreen />} path="/opportunities/:opportunityId/edit" />
      <Route
        element={<GroupSimulationScreen />}
        path="/opportunities/:opportunityId/group-simulation"
      />
      <Route element={<TermsScreen />} path="/terms" />
      <Route element={<VocabularyScreen />} path="/vocabulary" />
      <Route element={<MissingScreen />} path="*" />
    </Routes>
  );
}
