import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import { ButtonLink } from '#source/client/design-system/button';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { IconKind } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { usePageTitle } from '#source/client/page-title';
import { groupLotsPath, groupsPath } from '#source/client/paths';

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
