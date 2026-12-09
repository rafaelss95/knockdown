import { createRouter } from "@solidjs/router";
import { applicationBase } from "#source/client/paths.ts";
import { HomeScreen } from "#source/client/screens/home.tsx";
import { MissingScreen } from "#source/client/screens/missing.tsx";

export const Router = createRouter({
  base: applicationBase(),
  routes: [
    { component: HomeScreen, path: "/" },
    { component: MissingScreen, path: "*404" },
  ],
});
