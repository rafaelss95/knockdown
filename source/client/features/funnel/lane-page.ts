import { startTransition, useCallback, useState } from 'react';
import type { FunnelBoard, LaneCard } from '#source/client/features/funnel/funnel-moves';
import { useStoreValue } from '#source/client/store';

const FIRST_CARD_COUNT = 12;
const NEXT_CARD_COUNT = 24;

export function useLanePage(board: FunnelBoard, cards: readonly LaneCard[]): ShownPage {
  const [page, setPage] = useState<LanePage>(() => ({
    arrivedIds: new Set(),
    cards,
    shownCount: FIRST_CARD_COUNT,
  }));
  const shownCount = useStoreValue(board.view, (view) =>
    Math.max(
      page.shownCount,
      countUntil(cards, (id) => id === view.movedId),
    ),
  );
  if (page.cards !== cards || page.shownCount !== shownCount) {
    setPage(pageAfter(page, cards, shownCount));
  }
  const handleEndReached = useCallback((): void => {
    startTransition(() => {
      setPage((current) => ({
        arrivedIds: current.arrivedIds,
        cards: current.cards,
        shownCount: current.shownCount + NEXT_CARD_COUNT,
      }));
    });
  }, []);
  return {
    arrivedIds: page.arrivedIds,
    handleEndReached,
    hasMore: cards.length > page.shownCount,
    shown: cards.slice(0, page.shownCount),
  };
}

function pageAfter(page: LanePage, cards: readonly LaneCard[], shownCount: number): LanePage {
  const earlierIds = idsOf(page.cards);
  const shownIds = idsOf(page.cards.slice(0, page.shownCount));
  const nextCount = Math.max(
    shownCount,
    countUntil(cards, (id) => shownIds.has(id)),
  );
  const arrivedIds = [...idsOf(cards.slice(0, nextCount))].filter(
    (id) => page.arrivedIds.has(id) || !earlierIds.has(id),
  );
  return { arrivedIds: new Set(arrivedIds), cards, shownCount: nextCount };
}

function countUntil(cards: readonly LaneCard[], isSought: (id: string) => boolean): number {
  return cards.findLastIndex((card) => isSought(card.item.opportunity.id)) + 1;
}

function idsOf(cards: readonly LaneCard[]): Set<string> {
  return new Set(cards.map((card) => card.item.opportunity.id));
}

type LanePage = { arrivedIds: ReadonlySet<string>; cards: readonly LaneCard[]; shownCount: number };

type ShownPage = {
  arrivedIds: ReadonlySet<string>;
  handleEndReached: () => void;
  hasMore: boolean;
  shown: readonly LaneCard[];
};
