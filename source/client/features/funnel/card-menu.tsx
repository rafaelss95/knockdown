import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { FunnelBoard, LaneCard } from '#source/client/features/funnel/funnel-moves';
import { copy } from '#source/client/copy';
import { cardHandle } from '#source/client/design-system/kanban';
import { Menu } from '#source/client/design-system/menu';
import { cardOf } from '#source/client/features/funnel/funnel-moves';
import { useStoreValue } from '#source/client/store';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { funnelColumns } from '#source/domain/funnel';

export function CardMenu(props: CardMenuProps): ReactNode {
  const { board } = props;
  const card = cardOf(
    props.cards,
    useStoreValue(board.view, (view) => view.chooserId),
  );
  const [shown, setShown] = useState(card);
  if (card != null && shown !== card) {
    setShown(card);
  }
  const anchor = useMemo(
    () => (shown == null ? null : cardHandle(shown.item.opportunity.id)),
    [shown],
  );
  if (shown == null || anchor == null) {
    return null;
  }
  const opportunityId = shown.item.opportunity.id;
  return (
    <Menu.Anchored
      anchor={anchor}
      isOpen={card != null}
      key={opportunityId}
      label={copy.action.moveTo}
      onClose={() => {
        board.closeChooser(opportunityId);
      }}
    >
      {funnelColumns.flatMap((column) =>
        column !== shown.column
          ? [
              <Menu.Action
                key={column}
                onClick={() => {
                  board.request(shown, column);
                }}
              >
                {funnelColumnLabel(column)}
              </Menu.Action>,
            ]
          : [],
      )}
    </Menu.Anchored>
  );
}

type CardMenuProps = { board: FunnelBoard; cards: ReadonlyArray<LaneCard> };
