import type { ReactNode } from 'react';
import { memo } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { CardLook } from '#source/client/features/funnel/funnel-card';
import type { FunnelBoard, LaneCard } from '#source/client/features/funnel/funnel-moves';
import type { FunnelColumn } from '#source/domain/funnel';
import { KanbanCards, KanbanEnd } from '#source/client/design-system/kanban';
import { FunnelCard } from '#source/client/features/funnel/funnel-card';
import { useLanePage } from '#source/client/features/funnel/lane-page';

const SteadyCard = memo(FunnelCard);

export function LaneCards(props: LaneCardsProps): ReactNode {
  const { board, notes } = props;
  const page = useLanePage(board, props.laneId, props.cards);
  return (
    <>
      <KanbanCards>
        {page.shown.map(({ column, item }) => (
          <SteadyCard
            board={board}
            column={column}
            drag={props.drag}
            isArriving={page.arrivedIds.has(item.opportunity.id)}
            item={item}
            key={item.opportunity.id}
            look={props.look}
            note={notes.get(item.opportunity.id) ?? null}
          />
        ))}
        {props.slot}
      </KanbanCards>
      {page.hasMore ? (
        <KanbanEnd key={page.shown.length} onReached={page.handleEndReached} />
      ) : null}
    </>
  );
}

type LaneCardsProps = {
  board: FunnelBoard;
  cards: ReadonlyArray<LaneCard>;
  drag: CardDrag;
  laneId: FunnelColumn;
  look: CardLook;
  notes: CardNotes;
  slot: ReactNode;
};

export type CardNotes = ReadonlyMap<string, string | null>;
