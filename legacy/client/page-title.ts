import { createEffect } from "solid-js";
import { pageTitle } from "#source/client/copy.ts";

export function usePageTitle(title: () => string): void {
  createEffect(
    () => pageTitle(title()),
    (text) => {
      document.title = text;
    },
  );
}
