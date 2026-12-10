import type { JSX } from "@solidjs/web";
import { copy } from "#source/client/copy.ts";
import { lotsPath } from "#source/client/paths.ts";

export function MissingScreen(): JSX.Element {
  return (
    <section class="panel" role="alert">
      <h1>{copy.missingPageTitle}</h1>
      <p class="muted">{copy.missingPageHelp}</p>
      <a class="button" href={lotsPath()}>
        {copy.backToList}
      </a>
    </section>
  );
}
