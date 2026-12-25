import type { ReactNode } from 'react';
import { memo, useMemo, useState } from 'react';
import type { CardDrag, DragView } from '#source/client/features/funnel/card-drag';
import type {
  BoardView,
  FunnelBoard,
  FunnelLane,
  FunnelMoves,
  LaneCard,
} from '#source/client/features/funnel/funnel-moves';
import type { FormSubmit } from '#source/client/forms';
import type { FunnelView } from '#source/contract/api';
import type { FunnelLot } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonLook, HandleButton } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { Dialog, DialogForm, Sheet } from '#source/client/design-system/dialog';
import { EmptyState } from '#source/client/design-system/empty-state';
import { PauseIcon, StopIcon } from '#source/client/design-system/icon';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanEnd,
  KanbanSlot,
} from '#source/client/design-system/kanban';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { LiveRegion } from '#source/client/design-system/live-region';
import { ProblemList } from '#source/client/design-system/problem-list';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { TextField } from '#source/client/design-system/text-field';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { MovedLots } from '#source/client/features/common/moved-lots';
import { TargetForm } from '#source/client/features/common/target-form';
import { verdictIcon, verdictTextTone } from '#source/client/features/common/verdict-badge';
import { CardMenu } from '#source/client/features/funnel/card-menu';
import { cardOf, cardsIn, funnelLanes } from '#source/client/features/funnel/funnel-moves';
import { useLanePage } from '#source/client/features/funnel/lane-page';
import { StageDeadline } from '#source/client/features/funnel/stage-deadline';
import { moneyOrDash } from '#source/client/format';
import { formText, submittedForm } from '#source/client/forms';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { useStoreValue } from '#source/client/store';
import {
  moveCardLabel,
  moveReasonLabel,
  funnelColumnLabel,
  verdictLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  discardedByText,
  discardedCountText,
  lotNumberText,
  moveLotsTitle,
} from '#source/client/texts/sentences';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { FunnelColumn } from '#source/domain/funnel';
import { Verdict } from '#source/domain/verdict';

const emptyNotes: CardNotes = new Map();
const emptyProblems: readonly string[] = [];
const SteadyCard = memo(FunnelCard);
const SteadyLane = memo(FunnelLaneSection, isSameLane);

enum CardLook {
  COLUMN = 'column',
  GROUPED_COLUMN = 'grouped-column',
  SHEET = 'sheet',
}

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

function LaneCards(props: LaneCardsProps): ReactNode {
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

function isDropTarget(view: DragView, lane: FunnelLane, cards: readonly LaneCard[]): boolean {
  return (
    view.draggedId != null && view.target === lane.target && cardOf(cards, view.draggedId) == null
  );
}

function isSameLane(before: FunnelLaneProps, after: FunnelLaneProps): boolean {
  return (
    before.board === after.board &&
    before.drag === after.drag &&
    before.lane === after.lane &&
    before.cards.length === after.cards.length &&
    before.cards.every((card, index) => {
      const other = after.cards[index];
      return card.column === other?.column && card.item === other.item;
    })
  );
}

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
        route="discarded"
        title={copy.funnel.discardedLots}
      >
        {cards.length === 0 ? (
          <EmptyState
            icon={StopIcon}
            text={copy.funnel.discardedEmptyText}
            title={copy.funnel.discardedEmpty}
          />
        ) : (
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
        )}
      </Sheet>
    </>
  );
}

function FunnelCard(props: FunnelCardProps): ReactNode {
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

function MoveProblems(props: MoveProblemsProps): ReactNode {
  const failed = useStoreValue(props.board.view, (view) => view.problems);
  return <ProblemList key={failed?.opportunityId} problems={failed?.problems ?? emptyProblems} />;
}

function problemsIn(view: BoardView, opportunityId: string | null): readonly string[] {
  return view.problems?.opportunityId === opportunityId ? view.problems.problems : emptyProblems;
}

function discardText(note: DiscardNote): string | null {
  if (note.automaticReason != null) {
    return `${copy.funnel.discardedAutomatically}: ${moveReasonLabel(note.automaticReason)}`;
  }
  return note.movedByName == null ? null : discardedByText(note.movedByName, note.reasonText ?? '');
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

function ReasonDialog(props: ReasonDialogProps): ReactNode {
  const { board } = props;
  const pending = useStoreValue(board.view, (view) => view.pending);
  const isBusy = useStoreValue(board.view, (view) => view.busyId != null);
  const pendingId = pending?.card.item.opportunity.id ?? null;
  const problems = useStoreValue(board.view, (view) => problemsIn(view, pendingId));
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (pending == null) {
      return;
    }
    await board.move(pending.card, pending.to, formText(form, 'reason'));
  };
  return (
    <Dialog
      isOpen={pending != null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          board.closeReason();
        }
      }}
      route="move-reason"
      title={moveLotsTitle(1)}
    >
      <DialogForm.Root
        actions={
          <>
            <DialogForm.Cancel
              onClick={() => {
                board.closeReason();
              }}
            />
            <Button isBusy={isBusy} isSubmit>
              {copy.action.save}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        {pending == null ? null : (
          <MovedLots
            column={pending.to}
            lots={[
              {
                id: pending.card.item.opportunity.id,
                title: lotTitle(pending.card.item.opportunity.lot),
              },
            ]}
          />
        )}
        <TextField
          label={copy.common.reason}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="reason"
        />
        <ProblemList problems={problems} />
      </DialogForm.Root>
    </Dialog>
  );
}

type FunnelLaneProps = {
  board: FunnelBoard;
  cards: readonly LaneCard[];
  drag: CardDrag;
  lane: FunnelLane;
};

type CardNotes = ReadonlyMap<string, string | null>;

type LaneCardsProps = {
  board: FunnelBoard;
  cards: readonly LaneCard[];
  drag: CardDrag;
  laneId: FunnelColumn;
  look: CardLook;
  notes: CardNotes;
  slot: ReactNode;
};

type CardBodyProps = { column: FunnelColumn; item: FunnelLot; look: CardLook; note: string | null };

type CardSummaryProps = { item: FunnelLot };

type DiscardNote = FunnelView['discards'][number];

type DiscardedLotsProps = { moves: FunnelMoves; notes: readonly DiscardNote[] };

type FunnelCardProps = {
  board: FunnelBoard;
  column: FunnelColumn;
  drag: CardDrag;
  isArriving: boolean;
  item: FunnelLot;
  look: CardLook;
  note: string | null;
};

type MoveProblemsProps = { board: FunnelBoard };

type ReasonDialogProps = { board: FunnelBoard };

type FunnelLanesProps = { moves: FunnelMoves };

type FunnelPauseProps = {
  assumptions: FunnelView['group']['assumptions'];
  groupId: string;
  isAdmin: boolean;
  onChanged: () => void;
};
