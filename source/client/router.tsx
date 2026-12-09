import { createRouter } from "@solidjs/router";
import { applicationBase } from "#source/client/paths.ts";
import { GroupsScreen } from "#source/client/screens/groups.tsx";
import { HomeScreen } from "#source/client/screens/home.tsx";
import { MissingScreen } from "#source/client/screens/missing.tsx";

export const Router = createRouter({
  base: applicationBase(),
  routes: [
    { component: HomeScreen, path: "/" },
    { component: GroupsScreen, path: "/groups" },
    { component: MissingScreen, path: "*404" },
  ],
});
