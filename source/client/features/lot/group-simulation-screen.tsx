import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { loadLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import { ButtonLink, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { PageHeader } from '#source/client/design-system/page-header';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { SimulationTool } from '#source/client/features/lot/simulation-tool';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { lotPath } from '#source/client/paths';
import { screenCopy } from '#source/client/texts/screen-copy';

export function GroupSimulationScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params.opportunityId ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  usePageTitle(screenCopy.scenario.simulateGroup);
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <LoadedScreen loaded={loaded}>
      {(lot) => (
        <>
          <PageHeader
            actions={
              <ButtonLink
                href={lotPath(opportunityId)}
                look={ButtonLook.SECONDARY}
                size={ButtonSize.SMALL}
              >
                {copy.lot.name}
              </ButtonLink>
            }
            subtitle={`${lot.opportunity.lot.address} · ${screenCopy.scenario.simulationNote}`}
            title={screenCopy.scenario.simulateGroup}
          />
          <Panel isTitleHidden look={PanelLook.PLAIN} title={screenCopy.scenario.simulateGroup}>
            <SimulationTool lot={lot} opportunityId={opportunityId} />
          </Panel>
        </>
      )}
    </LoadedScreen>
  );
}
