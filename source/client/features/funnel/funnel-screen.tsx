import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { FunnelView } from '#source/contract/api';
import { loadFunnel } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { PageHeader } from '#source/client/design-system/page-header';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { NewLotForm } from '#source/client/features/common/new-lot-form';
import {
  FunnelLanes,
  FunnelPause,
  DiscardedLots,
} from '#source/client/features/funnel/funnel-lanes';
import { funnelLanes, useFunnelMoves } from '#source/client/features/funnel/funnel-moves';
import { TriageRules } from '#source/client/features/funnel/triage-rules';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { funnelSummaryText } from '#source/client/texts/sentences';

export function FunnelScreen(): ReactNode {
  const params = useParams();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(async () => loadFunnel(groupId), groupId);
  const handleChanged = loaded.reload;
  usePageTitle(copy.funnel.title);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <FunnelContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </LoadedScreen>
  );
}

function FunnelContent(props: FunnelContentProps): ReactNode {
  const { view } = props;
  const moves = useFunnelMoves(view.items, props.onChanged);
  const isPaused = view.group.assumptions.targetReturnInBasisPoints == null;
  return (
    <>
      <PageHeader
        actions={
          <>
            <DiscardedLots moves={moves} notes={view.discards} />
            <NewLotForm
              groupId={props.groupId}
              triggerLook={ButtonLook.SECONDARY}
              triggerSize={ButtonSize.SMALL}
            />
            <TriageRules groupId={props.groupId} />
          </>
        }
        subtitle={funnelSummaryText(view.items.length, funnelLanes.length)}
        title={copy.funnel.title}
      />
      {isPaused ? (
        <FunnelPause
          assumptions={view.group.assumptions}
          groupId={props.groupId}
          isAdmin={view.isAdmin}
          onChanged={props.onChanged}
        />
      ) : null}
      <FunnelLanes items={view.items} moves={moves} />
    </>
  );
}

type FunnelContentProps = { groupId: string; onChanged: () => void; view: FunnelView };
