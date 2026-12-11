import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { ButtonLink } from '#source/client/design-system/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { StatePage } from '#source/client/design-system/state-page.tsx';
import { usePageTitle } from '#source/client/page-title.ts';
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
