import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonLink } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { StatePage } from '#source/client/parts/state-page.tsx';
import { groupLotsPath, groupsPath } from '#source/client/paths.ts';

export function MissingScreen(): ReactNode {
  const groupId = useCurrentGroupId();
  usePageTitle(copy.missingPageTitle);
  return (
    <StatePage>
      <EmptyState
        icon={IconKind.DASHED}
        text={copy.missingPageHelp}
        title={copy.missingPageTitle}
        tone={EmptyTone.QUIET}
      >
        <ButtonLink href={groupId == null ? groupsPath() : groupLotsPath(groupId)}>
          {copy.goToLots}
        </ButtonLink>
      </EmptyState>
    </StatePage>
  );
}
