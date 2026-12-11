import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { BoardView } from '#source/contract/api.ts';
import { loadBoard } from '#source/client/api/groups.ts';
import { boardSummaryText, copy } from '#source/client/copy.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { BoardLanes, BoardPause, DiscardedLots } from '#source/client/parts/board-lanes.tsx';
import { boardLanes, useBoardMoves } from '#source/client/parts/board-moves.ts';
import { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { NewLotDialog } from '#source/client/parts/new-lot-dialog.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { TriageRules } from '#source/client/parts/triage-rules.tsx';

export function BoardScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadBoard(groupId), groupId);
  const handleChanged = loaded.reload;
  usePageTitle(copy.triage);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />}
      loaded={loaded}
    >
      {(view) => <BoardContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </Loaded>
  );
}

function BoardContent(props: BoardContentProps): ReactNode {
  const { view } = props;
  const moves = useBoardMoves(view.items);
  const isPaused = view.group.assumptions.targetReturnInBasisPoints == null;
  return (
    <>
      <PageHeader
        actions={
          <>
            <DiscardedLots moves={moves} />
            <NewLotDialog
              groupId={props.groupId}
              triggerSize={ButtonSize.SMALL}
              triggerTone={ButtonTone.SECONDARY}
            />
            <TriageRules groupId={props.groupId} />
          </>
        }
        subtitle={boardSummaryText(view.items.length, boardLanes.length)}
        title={copy.triage}
      />
      {isPaused ? (
        <BoardPause
          assumptions={view.group.assumptions}
          groupId={props.groupId}
          onChanged={props.onChanged}
        />
      ) : null}
      <BoardLanes items={view.items} moves={moves} />
    </>
  );
}

type BoardContentProps = {
  groupId: string;
  onChanged: () => void;
  view: BoardView;
};
