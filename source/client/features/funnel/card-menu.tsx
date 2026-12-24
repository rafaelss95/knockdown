import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FunnelBoard, LaneCard } from '#source/client/features/funnel/funnel-moves';
import { copy } from '#source/client/copy';
import { Menu } from '#source/client/design-system/menu';
import { cardOf } from '#source/client/features/funnel/funnel-moves';
import { useStoreValue } from '#source/client/store';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { funnelColumns } from '#source/domain/funnel';

export function CardMenu(props: CardMenuProps): ReactNode {
  const { board } = props;
  const chooser = useStoreValue(board.view, (view) => view.chooser);
  const card = chooser == null ? null : cardOf(props.cards, chooser.opportunityId);
  const [shown, setShown] = useState<ShownMenu | null>(null);
  const anchor = chooser?.anchor ?? null;
  if (card != null && (shown?.card !== card || shown.anchor !== anchor)) {
    setShown({ anchor, card });
  }
  if (shown == null) {
    return null;
  }
  const opportunityId = shown.card.item.opportunity.id;
  return (
    <Menu.Anchored
      anchor={shown.anchor}
      isOpen={card != null}
      key={opportunityId}
      label={copy.action.moveTo}
      onClose={() => {
        board.closeChooser(opportunityId);
      }}
    >
      {funnelColumns
        .filter((column) => column !== shown.card.column)
        .map((column) => (
          <Menu.Action
            key={column}
            onClick={() => {
              board.request(shown.card, column);
            }}
          >
            {funnelColumnLabel(column)}
          </Menu.Action>
        ))}
    </Menu.Anchored>
  );
}

type CardMenuProps = { board: FunnelBoard; cards: readonly LaneCard[] };

type ShownMenu = { anchor: HTMLElement | null; card: LaneCard };
