import type { ReactNode } from 'react';
import { memo } from 'react';
import type { CardDrag, DragView } from '#source/client/features/funnel/card-drag';
import type {
  FunnelBoard,
  FunnelLane,
  FunnelMoves,
  LaneCard,
} from '#source/client/features/funnel/funnel-moves';
import type { CardNotes } from '#source/client/features/funnel/lane-cards';
import type { FunnelView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { ButtonLook } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { PauseIcon } from '#source/client/design-system/icon';
import { Kanban, KanbanColumn, KanbanSlot } from '#source/client/design-system/kanban';
import { LiveRegion } from '#source/client/design-system/live-region';
import { Tone } from '#source/client/design-system/tone';
import { TargetForm } from '#source/client/features/common/target-form';
import { CardMenu } from '#source/client/features/funnel/card-menu';
import { CardLook } from '#source/client/features/funnel/funnel-card';
import { cardOf, cardsIn, funnelLanes } from '#source/client/features/funnel/funnel-moves';
import { LaneCards } from '#source/client/features/funnel/lane-cards';
import { ReasonDialog, MoveProblems } from '#source/client/features/funnel/reason-dialog';
import { useStoreValue } from '#source/client/store';
import { FunnelColumn } from '#source/domain/funnel';

const emptyNotes: CardNotes = new Map();
const SteadyLane = memo(FunnelLaneSection, isSameLane);

export function FunnelLanes(props: FunnelLanesProps): ReactNode {
  const { announcement, board, drag, lanes } = props.moves;
  const isDragging = useStoreValue(drag.view, (view) => view.draggedId != null);
  return (
    <>
      <LiveRegion>{announcement}</LiveRegion>
      <Kanban isDragging={isDragging}>
        {funnelLanes.map((lane) => (
          <SteadyLane
            board={board}
            cards={cardsIn(lanes, lane.target)}
            drag={drag}
            key={lane.target}
            lane={lane}
          />
        ))}
      </Kanban>
      <CardMenu board={board} cards={funnelLanes.flatMap((lane) => cardsIn(lanes, lane.target))} />
      <MoveProblems board={board} />
      <ReasonDialog board={board} />
    </>
  );
}

export function FunnelPause(props: FunnelPauseProps): ReactNode {
  return (
    <Callout
      action={
        props.isAdmin ? (
          <TargetForm
            assumptions={props.assumptions}
            groupId={props.groupId}
            onView={() => {
              props.onChanged();
            }}
            triggerLook={ButtonLook.TEXT}
          />
        ) : null
      }
      icon={PauseIcon}
      tone={Tone.WARNING}
    >
      {copy.funnel.paused}
    </Callout>
  );
}

function FunnelLaneSection(props: FunnelLaneProps): ReactNode {
  const { cards, lane } = props;
  const isTarget = useStoreValue(props.drag.view, (view) => isDropTarget(view, lane, cards));
  return (
    <KanbanColumn
      columnId={lane.target}
      count={cards.length}
      isDropTarget={isTarget}
      isHighlighted={lane.target === FunnelColumn.READY_TO_BID}
      label={lane.label}
      note={lane.note}
    >
      <LaneCards
        board={props.board}
        cards={cards}
        drag={props.drag}
        laneId={lane.target}
        look={lane.columns.length > 1 ? CardLook.GROUPED_COLUMN : CardLook.COLUMN}
        notes={emptyNotes}
        slot={isTarget ? <KanbanSlot key="slot" label={copy.import.dropHere} /> : null}
      />
    </KanbanColumn>
  );
}

function isDropTarget(view: DragView, lane: FunnelLane, cards: ReadonlyArray<LaneCard>): boolean {
  return (
    view.draggedId != null && view.target === lane.target && cardOf(cards, view.draggedId) == null
  );
}

function isSameLane(before: FunnelLaneProps, after: FunnelLaneProps): boolean {
  return (
    before.board === after.board &&
    before.drag === after.drag &&
    before.lane === after.lane &&
    areSameCards(before.cards, after.cards)
  );
}

function areSameCards(before: ReadonlyArray<LaneCard>, after: ReadonlyArray<LaneCard>): boolean {
  return (
    before.length === after.length &&
    before.every((card, index) => {
      const other = after[index];
      return card.column === other?.column && card.item === other.item;
    })
  );
}

type FunnelLaneProps = {
  board: FunnelBoard;
  cards: ReadonlyArray<LaneCard>;
  drag: CardDrag;
  lane: FunnelLane;
};

type FunnelLanesProps = { moves: FunnelMoves };

type FunnelPauseProps = {
  assumptions: FunnelView['group']['assumptions'];
  groupId: string;
  isAdmin: boolean;
  onChanged: () => void;
};
