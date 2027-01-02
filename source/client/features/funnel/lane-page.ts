import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { startTransition, useCallback, useEffect, useState } from 'react';
import { NavigationType, useNavigationType } from 'react-router';
import type { FunnelBoard, LaneCard } from '#source/client/features/funnel/funnel-moves';
import type { FunnelColumn } from '#source/domain/funnel';
import { useStoreValue } from '#source/client/store';

const FIRST_CARD_COUNT = 12;
const NEXT_CARD_COUNT = 24;
const PAGE_STORAGE_PREFIX = 'lane:';

export function useLanePage(
  board: FunnelBoard,
  laneId: FunnelColumn,
  cards: ReadonlyArray<LaneCard>,
): ShownPage {
  const storageKey = `${PAGE_STORAGE_PREFIX}${board.groupId}:${laneId}`;
  const isReturning = useNavigationType() === NavigationType.Pop;
  const [page, setPage] = useState<LanePage>(() => ({
    arrivedIds: new Set(),
    cards,
    shownCount: isReturning ? storedCount(storageKey) : FIRST_CARD_COUNT,
  }));
  const shownCount = useStoreValue(board.view, (view) =>
    Math.max(
      page.shownCount,
      countUntil(cards, (id) => id === view.movedId || id === view.chooserId),
    ),
  );
  if (page.cards !== cards || page.shownCount !== shownCount) {
    setPage(pageAfter(page, cards, shownCount));
  }
  useEffect(() => {
    saveCount(storageKey, page.shownCount);
  }, [page.shownCount, storageKey]);
  const handleEndReached = useCallback(
    (): void =>
      startTransition(() =>
        setPage((current) => ({
          arrivedIds: current.arrivedIds,
          cards: current.cards,
          shownCount: current.shownCount + NEXT_CARD_COUNT,
        })),
      ),
    [],
  );
  return {
    arrivedIds: page.arrivedIds,
    handleEndReached,
    hasMore: cards.length > page.shownCount,
    shown: cards.slice(0, page.shownCount),
  };
}

function storedCount(key: string): number {
  try {
    const count = numberOrNull(sessionStorage.getItem(key)) ?? FIRST_CARD_COUNT;
    return Number.isInteger(count) ? Math.max(count, FIRST_CARD_COUNT) : FIRST_CARD_COUNT;
  } catch {
    return FIRST_CARD_COUNT;
  }
}

function saveCount(key: string, count: number): boolean {
  try {
    sessionStorage.setItem(key, String(count));
    return true;
  } catch {
    return false;
  }
}

function pageAfter(page: LanePage, cards: ReadonlyArray<LaneCard>, shownCount: number): LanePage {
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

function countUntil(cards: ReadonlyArray<LaneCard>, isSought: (id: string) => boolean): number {
  return cards.findLastIndex((card) => isSought(card.item.opportunity.id)) + 1;
}

function idsOf(cards: ReadonlyArray<LaneCard>): ReadonlySet<string> {
  return new Set(cards.map((card) => card.item.opportunity.id));
}

type LanePage = {
  arrivedIds: ReadonlySet<string>;
  cards: ReadonlyArray<LaneCard>;
  shownCount: number;
};

type ShownPage = {
  arrivedIds: ReadonlySet<string>;
  handleEndReached: () => void;
  hasMore: boolean;
  shown: ReadonlyArray<LaneCard>;
};
