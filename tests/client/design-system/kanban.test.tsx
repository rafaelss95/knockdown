import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { KanbanCard, KanbanCards } from '#source/client/design-system/kanban';
import { required } from '#tests/support/required';

const CARD_HEIGHT_IN_PIXELS = 50;
const CARD_WIDTH_IN_PIXELS = 300;
const FAR_IN_PIXELS = 120;
const NEAR_IN_PIXELS = 40;
const cardIds = ['first', 'second'];

afterEach(() => {
  vi.restoreAllMocks();
});

test('keeps a dragged card under the pointer while the cards have a place on the page', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(placeOf);
  const { rerender } = render(<Lane left={null} />);
  const card = required(screen.getByText('first').closest('li'));
  for (const left of [NEAR_IN_PIXELS, FAR_IN_PIXELS]) {
    rerender(<Lane left={left} />);
    await waitFor(() => {
      expect(card.style.transform.replace('translateX', 'translate')).toContain(
        `translate(${String(left)}px)`,
      );
    });
  }
  rerender(<Lane left={null} />);
  await waitFor(() => {
    expect(card.style.transform).not.toContain('translate');
  });
});

function placeOf(this: Element): DOMRect {
  const siblings = [...(this.parentElement?.children ?? [])];
  return new DOMRect(
    0,
    siblings.indexOf(this) * CARD_HEIGHT_IN_PIXELS,
    CARD_WIDTH_IN_PIXELS,
    CARD_HEIGHT_IN_PIXELS,
  );
}

function Lane({ left }: LaneProps): ReactNode {
  return (
    <KanbanCards>
      {cardIds.map((cardId, index) => (
        <KanbanCard
          cardId={cardId}
          dragOffset={left == null || index > 0 ? null : { left, top: 0 }}
          isArriving={false}
          isBusy={false}
          isHighlighted={false}
          key={cardId}
        >
          {cardId}
        </KanbanCard>
      ))}
    </KanbanCards>
  );
}

type LaneProps = { left: number | null };
