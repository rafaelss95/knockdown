import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { loadLot } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonLink, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { SimulationTool } from '#source/client/parts/simulation-tool.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { Surface } from '#source/client/parts/surface.tsx';
import { lotPath } from '#source/client/paths.ts';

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
