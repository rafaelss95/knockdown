import type { JSX } from '@solidjs/web';
import { copy } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonLink } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { groupsPath } from '#source/client/paths.ts';

export function MissingScreen(): JSX.Element {
  usePageTitle(() => copy.missingPageTitle);
  return (
    <div class="state-page">
      <EmptyState
        icon={IconKind.DASHED}
        text={copy.missingPageHelp}
        title={copy.missingPageTitle}
        tone={EmptyTone.QUIET}
      >
        <ButtonLink href={groupsPath()}>{copy.openGroups}</ButtonLink>
      </EmptyState>
    </div>
  );
}
