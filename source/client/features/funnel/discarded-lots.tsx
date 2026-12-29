import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type {
  FunnelMoves,
  FunnelBoard,
  LaneCard,
} from '#source/client/features/funnel/funnel-moves';
import type { CardNotes } from '#source/client/features/funnel/lane-cards';
import type { FunnelView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { Button, ButtonLook, ButtonSize } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { StopIcon } from '#source/client/design-system/icon';
import { Sheet } from '#source/client/design-system/sheet';
import { CardMenu } from '#source/client/features/funnel/card-menu';
import { CardLook } from '#source/client/features/funnel/funnel-card';
import { cardsIn } from '#source/client/features/funnel/funnel-moves';
import { LaneCards } from '#source/client/features/funnel/lane-cards';
import { moveReasonLabel } from '#source/client/texts/group-labels';
import { discardedByText, discardedCountText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';
import { FunnelColumn } from '#source/domain/funnel';

export function DiscardedLots(props: DiscardedLotsProps): ReactNode {
  const { board, drag, lanes } = props.moves;
  const [isOpen, setIsOpen] = useState(false);
  const cards = cardsIn(lanes, FunnelColumn.DISCARDED);
  const notes = useMemo(
    () => new Map(props.notes.map((note) => [note.opportunityId, discardText(note)])),
    [props.notes],
  );
  return (
    <>
      <Button
        icon={StopIcon}
        isExpanded={isOpen}
        look={ButtonLook.SECONDARY}
        onClick={() => {
          setIsOpen(true);
        }}
        size={ButtonSize.SMALL}
      >
        {discardedCountText(cards.length)}
      </Button>
      <Sheet
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route={DialogName.DISCARDED}
        title={copy.funnel.discardedLots}
      >
        <DiscardedCards board={board} cards={cards} drag={drag} notes={notes} />
      </Sheet>
    </>
  );
}

function DiscardedCards({ board, cards, drag, notes }: DiscardedCardsProps): ReactNode {
  if (cards.length === 0) {
    return (
      <EmptyState
        icon={StopIcon}
        text={copy.funnel.discardedEmptyText}
        title={copy.funnel.discardedEmpty}
      />
    );
  }
  return (
    <>
      <LaneCards
        board={board}
        cards={cards}
        drag={drag}
        laneId={FunnelColumn.DISCARDED}
        look={CardLook.SHEET}
        notes={notes}
        slot={null}
      />
      <CardMenu board={board} cards={cards} />
    </>
  );
}

function discardText(note: DiscardNote): string | null {
  if (note.automaticReason != null) {
    return `${copy.funnel.discardedAutomatically}: ${moveReasonLabel(note.automaticReason)}`;
  }
  return note.movedByName == null ? null : discardedByText(note.movedByName, note.reasonText ?? '');
}

type DiscardNote = FunnelView['discards'][number];

type DiscardedCardsProps = {
  board: FunnelBoard;
  cards: ReadonlyArray<LaneCard>;
  drag: CardDrag;
  notes: CardNotes;
};

type DiscardedLotsProps = { moves: FunnelMoves; notes: ReadonlyArray<DiscardNote> };
