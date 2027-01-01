import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { ButtonLink } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { DashedIcon } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { usePageTitle } from '#source/client/page-title';
import { homePath } from '#source/client/paths';

export function MissingScreen(): ReactNode {
  usePageTitle(copy.app.missingPageTitle);
  return (
    <StatePage>
      <EmptyState
        icon={DashedIcon}
        text={copy.app.missingPageHelp}
        title={copy.app.missingPageTitle}
      >
        <ButtonLink href={homePath()}>{copy.app.home}</ButtonLink>
      </EmptyState>
    </StatePage>
  );
}
