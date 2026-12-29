import type { ReactNode } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { FunnelBoard } from '#source/client/features/funnel/funnel-moves';
import type { FunnelLot } from '#source/contract/shared';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { HandleButton } from '#source/client/design-system/button';
import { KanbanCard } from '#source/client/design-system/kanban';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { HammerMark } from '#source/client/features/common/brand-mark';
import { verdictIcon, verdictTextTone } from '#source/client/features/common/verdict-badge';
import { StageDeadline } from '#source/client/features/funnel/stage-deadline';
import { moneyOrDash } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { useStoreValue } from '#source/client/store';
import { funnelColumnLabel, moveCardLabel, verdictLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { lotNumberText } from '#source/client/texts/sentences';
import { Verdict } from '#source/domain/verdict';

export enum CardLook {
  COLUMN = 'column',
  GROUPED_COLUMN = 'grouped-column',
  SHEET = 'sheet',
}

export function FunnelCard(props: FunnelCardProps): ReactNode {
  const { board, drag, item } = props;
  const opportunityId = item.opportunity.id;
  const title = lotTitle(item.opportunity.lot);
  const dragOffset = useStoreValue(drag.view, (view) =>
    view.draggedId === opportunityId ? view.offset : null,
  );
  const isBusy = useStoreValue(board.view, (view) => view.busyId === opportunityId);
  const isChoosing = useStoreValue(board.view, (view) => view.chooserId === opportunityId);
  return (
    <KanbanCard
      cardId={opportunityId}
      dragOffset={dragOffset}
      isArriving={props.isArriving}
      isBusy={isBusy}
      isHighlighted={item.analysis.judgment.verdict === Verdict.WORTHWHILE}
    >
      <StretchedLink href={lotPath(opportunityId)} label={title} />
      <CardBody column={props.column} item={item} look={props.look} note={props.note} />
      <StageDeadline stage={item.analysis.upcomingStage} />
      <HandleButton
        isExpanded={isChoosing}
        label={moveCardLabel(title)}
        onClick={() => {
          if (drag.consumeDrag()) {
            return;
          }
          board.choose(opportunityId);
        }}
        onPointerDown={(event) => {
          drag.press(opportunityId, event);
        }}
        tooltip={copy.action.move}
      />
    </KanbanCard>
  );
}

function CardBody(props: CardBodyProps): ReactNode {
  switch (props.look) {
    case CardLook.COLUMN:
      return <CardSummary item={props.item} />;
    case CardLook.GROUPED_COLUMN:
      return (
        <>
          <CardSummary item={props.item} />
          <Badge tone={Tone.NEUTRAL}>{funnelColumnLabel(props.column)}</Badge>
        </>
      );
    case CardLook.SHEET:
      return (
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
          <Thumbnail
            alt={`${screenCopy.photo.caption} ${lotTitle(props.item.opportunity.lot)}`}
            source={props.item.opportunity.lot.photoLink}
            waitMark={<HammerMark />}
          />
          <Stack gap={Space.XXSMALL} isGrowing>
            <CardSummary item={props.item} />
            {props.note == null ? null : (
              <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
                {props.note}
              </Paragraph>
            )}
          </Stack>
        </Stack>
      );
  }
}

function CardSummary(props: CardSummaryProps): ReactNode {
  const { lot } = props.item.opportunity;
  const { verdict } = props.item.analysis.judgment;
  return (
    <>
      <Stack
        align={Alignment.END}
        direction={Direction.ROW}
        gap={Space.SMALL}
        isWrapped
        justify={Justification.BETWEEN}
      >
        <Text isSingleLine size={TextSize.TINY} tone={Emphasis.FAINT}>
          {lotNumberText(lot.sourceIdentifier)}
        </Text>
        <Text
          icon={verdictIcon(verdict)}
          isSingleLine
          size={TextSize.TINY}
          tone={verdictTextTone(verdict)}
          weight={TextWeight.BOLD}
        >
          {verdictLabel(verdict)}
        </Text>
      </Stack>
      <Paragraph size={TextSize.CAPTION} weight={TextWeight.SEMIBOLD}>
        {lotTitle(lot)}
      </Paragraph>
      <Paragraph isNumeric size={TextSize.TINY}>
        {moneyOrDash(lot.priceInCents)}
      </Paragraph>
    </>
  );
}

type CardBodyProps = { column: FunnelColumn; item: FunnelLot; look: CardLook; note: string | null };

type CardSummaryProps = { item: FunnelLot };

type FunnelCardProps = {
  board: FunnelBoard;
  column: FunnelColumn;
  drag: CardDrag;
  isArriving: boolean;
  item: FunnelLot;
  look: CardLook;
  note: string | null;
};
