import type { JSX } from "@solidjs/web";
import { copy } from "#source/client/copy.ts";
import { groupsPath } from "#source/client/paths.ts";

export function SelectGroupPanel(): JSX.Element {
  return (
    <section class="panel">
      <h1>{copy.myGroups}</h1>
      <p class="muted">{copy.emptyGroups}</p>
      <a class="button" href={groupsPath()}>
        {copy.openGroups}
      </a>
    </section>
  );
}
