import { createRouter } from "@solidjs/router";
import { applicationBase } from "#source/client/paths.ts";
import { BidsScreen } from "#source/client/screens/bids.tsx";
import { BoardScreen } from "#source/client/screens/board.tsx";
import { DossierScreen } from "#source/client/screens/dossier.tsx";
import { GroupScreen } from "#source/client/screens/group.tsx";
import { GroupsScreen } from "#source/client/screens/groups.tsx";
import { HomeScreen } from "#source/client/screens/home.tsx";
import { ImportScreen } from "#source/client/screens/import.tsx";
import { LotScreen } from "#source/client/screens/lot.tsx";
import { LotsScreen } from "#source/client/screens/lots.tsx";
import { MissingScreen } from "#source/client/screens/missing.tsx";
import { OnboardingScreen } from "#source/client/screens/onboarding.tsx";

export const Router = createRouter({
  base: applicationBase(),
  routes: [
    { component: HomeScreen, path: "/" },
    { component: OnboardingScreen, path: "/onboarding" },
    { component: LotsScreen, path: "/lotes" },
    { component: LotScreen, path: "/lotes/:loteId" },
    { component: DossierScreen, path: "/lotes/:loteId/dossie" },
    { component: BidsScreen, path: "/meus-lances" },
    { component: ImportScreen, path: "/importacoes" },
    { component: GroupsScreen, path: "/meus-grupos" },
    { component: GroupScreen, path: "/grupo" },
    { component: BoardScreen, path: "/triagem" },
    { component: MissingScreen, path: "*404" },
  ],
});
