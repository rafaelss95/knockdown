import type { JSX } from '@solidjs/web';
import { copy } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { groupsPath } from '#source/client/paths.ts';

export function MissingScreen(): JSX.Element {
  usePageTitle(() => copy.missingPageTitle);
  return (
    <section class="panel">
      <h1>{copy.missingPageTitle}</h1>
      <p>{copy.missingPageHelp}</p>
      <p>
        <a href={groupsPath()}>{copy.openGroups}</a>
      </p>
    </section>
  );
}
