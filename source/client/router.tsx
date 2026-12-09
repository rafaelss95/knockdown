import { createRouter } from "@solidjs/router";
import { applicationBase } from "#source/client/paths.ts";
import { GroupLotsScreen } from "#source/client/screens/group-lots.tsx";
import { GroupsScreen } from "#source/client/screens/groups.tsx";
import { HomeScreen } from "#source/client/screens/home.tsx";
import { LotScreen } from "#source/client/screens/lot.tsx";
import { MissingScreen } from "#source/client/screens/missing.tsx";

export const Router = createRouter({
  base: applicationBase(),
  routes: [
    { component: HomeScreen, path: "/" },
    { component: GroupsScreen, path: "/groups" },
    { component: GroupLotsScreen, path: "/groups/:groupId" },
    { component: LotScreen, path: "/opportunities/:opportunityId" },
    { component: MissingScreen, path: "*404" },
  ],
});
