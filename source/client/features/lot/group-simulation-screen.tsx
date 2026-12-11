import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { loadLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import { ButtonLink, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { PageHeader } from '#source/client/design-system/page-header';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Surface } from '#source/client/design-system/surface';
import { Loaded } from '#source/client/features/common/loaded';
import { SimulationTool } from '#source/client/features/lot/simulation-tool';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { lotPath } from '#source/client/paths';

export function GroupSimulationScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params['opportunityId'] ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  usePageTitle(copy.simulateGroup);
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={2} rowCount={4} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(lot) => (
        <>
          <PageHeader
            actions={
              <ButtonLink
                href={lotPath(opportunityId)}
                size={ButtonSize.SMALL}
                tone={ButtonTone.SECONDARY}
              >
                {copy.lotPage}
              </ButtonLink>
            }
            subtitle={`${lot.opportunity.lot.address} · ${copy.simulationNote}`}
            title={copy.simulateGroup}
          />
          <Surface label={copy.simulateGroup}>
            <SimulationTool lot={lot} opportunityId={opportunityId} />
          </Surface>
        </>
      )}
    </Loaded>
  );
}
