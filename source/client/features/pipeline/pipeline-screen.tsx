import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { PipelineView } from '#source/contract/api';
import { loadPipeline } from '#source/client/api/groups';
import { pipelineSummaryText, copy } from '#source/client/copy';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { PageHeader } from '#source/client/design-system/page-header';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Loaded } from '#source/client/features/common/loaded';
import { NewLotForm } from '#source/client/features/common/new-lot-form';
import {
  PipelineLanes,
  PipelinePause,
  DiscardedLots,
} from '#source/client/features/pipeline/pipeline-lanes';
import { pipelineLanes, usePipelineMoves } from '#source/client/features/pipeline/pipeline-moves';
import { TriageRules } from '#source/client/features/pipeline/triage-rules';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';

export function PipelineScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadPipeline(groupId), groupId);
  const handleChanged = loaded.reload;
  usePageTitle(copy.triage);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />}
      loaded={loaded}
    >
      {(view) => <PipelineContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </Loaded>
  );
}

function PipelineContent(props: PipelineContentProps): ReactNode {
  const { view } = props;
  const moves = usePipelineMoves(view.items, props.onChanged);
  const isPaused = view.group.assumptions.targetReturnInBasisPoints == null;
  return (
    <>
      <PageHeader
        actions={
          <>
            <DiscardedLots moves={moves} notes={view.discards} />
            <NewLotForm
              groupId={props.groupId}
              triggerSize={ButtonSize.SMALL}
              triggerTone={ButtonTone.SECONDARY}
            />
            <TriageRules groupId={props.groupId} />
          </>
        }
        subtitle={pipelineSummaryText(view.items.length, pipelineLanes.length)}
        title={copy.triage}
      />
      {isPaused ? (
        <PipelinePause
          assumptions={view.group.assumptions}
          groupId={props.groupId}
          isAdmin={view.isAdmin}
          onChanged={props.onChanged}
        />
      ) : null}
      <PipelineLanes items={view.items} moves={moves} />
    </>
  );
}

type PipelineContentProps = {
  groupId: string;
  onChanged: () => void;
  view: PipelineView;
};
