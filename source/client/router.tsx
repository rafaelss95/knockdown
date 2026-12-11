import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { ArchivedScreen } from '#source/client/features/archived/archived-screen';
import { BidsScreen } from '#source/client/features/bids/bids-screen';
import { MissingScreen } from '#source/client/features/common/missing-screen';
import { GroupsScreen } from '#source/client/features/groups/groups-screen';
import { HomeScreen } from '#source/client/features/home/home-screen';
import { ImportScreen } from '#source/client/features/imports/imports-screen';
import { DossierScreen } from '#source/client/features/lot/dossier-screen';
import { EditLotRedirect } from '#source/client/features/lot/edit-lot-redirect';
import { GroupSimulationScreen } from '#source/client/features/lot/group-simulation-screen';
import { LotScreen } from '#source/client/features/lot/lot-screen';
import { GroupLotsScreen } from '#source/client/features/lots/lots-screen';
import { NewLotScreen } from '#source/client/features/lots/new-lot-screen';
import { MembersScreen } from '#source/client/features/members/members-screen';
import { OnboardingScreen } from '#source/client/features/onboarding/onboarding-screen';
import { PipelineRedirect } from '#source/client/features/pipeline/pipeline-redirect';
import { PipelineScreen } from '#source/client/features/pipeline/pipeline-screen';
import { TermsScreen } from '#source/client/features/terms/terms-screen';
import { VocabularyScreen } from '#source/client/features/vocabulary/vocabulary-screen';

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
  );
}
