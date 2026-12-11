import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { BoardLane, BoardMoves } from '#source/client/features/board/board-moves.ts';
import type { FormSubmit } from '#source/client/forms.ts';
import type { BoardView } from '#source/contract/api.ts';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import {
  boardColumnLabel,
  copy,
  discardedCountText,
  lotNumberText,
  moveCardLabel,
  moveReasonQuestion,
  verdictLabel,
} from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import {
  Button,
  ButtonSize,
  ButtonTone,
  HandleButton,
} from '#source/client/design-system/button.tsx';
import { Callout, CalloutTone } from '#source/client/design-system/callout.tsx';
import { CoverLink } from '#source/client/design-system/cover-link.tsx';
import { DialogForm, ModalDialog, Sheet } from '#source/client/design-system/dialog.tsx';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanSlot,
} from '#source/client/design-system/kanban.tsx';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout.tsx';
import { LiveRegion } from '#source/client/design-system/live-region.tsx';
import { AnchoredMenu, MenuAction } from '#source/client/design-system/menu.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { boardLanes } from '#source/client/features/board/board-moves.ts';
import { StageDeadline } from '#source/client/features/board/stage-deadline.tsx';
import { TargetForm } from '#source/client/features/common/target-form.tsx';
import { verdictIcon, verdictTextTone } from '#source/client/features/common/verdict-badge.tsx';
import { moneyOrDash } from '#source/client/format.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { lotPath } from '#source/client/paths.ts';
import { BoardColumn, boardColumns } from '#source/domain/board.ts';
import { Verdict } from '#source/domain/verdict.ts';

export function BoardLanes(props: BoardLanesProps): ReactNode {
  return (
    <>
      <LiveRegion>{props.moves.announcement()}</LiveRegion>
      <Kanban isDragging={props.moves.drag.draggedId() != null}>
        {boardLanes.map((lane) => (
          <BoardLaneSection key={lane.target} lane={lane} moves={props.moves} />
        ))}
      </Kanban>
      <ReasonDialog items={props.items} moves={props.moves} />
    </>
  );
}

export function BoardPause(props: BoardPauseProps): ReactNode {
  return (
    <Callout
      action={
        <TargetForm
          assumptions={props.assumptions}
          groupId={props.groupId}
          onView={() => props.onChanged()}
          triggerTone={ButtonTone.TEXT}
        />
      }
      icon={IconKind.PAUSE}
      tone={CalloutTone.WARNING}
    >
      {copy.boardPaused}
    </Callout>
  );
}

function BoardLaneSection(props: BoardLaneProps): ReactNode {
  const { lane } = props;
  const items = lane.columns.flatMap((column) => props.moves.itemsIn(column));
  const isTarget = props.moves.isDropTarget(lane.target, lane.columns);
  return (
    <KanbanColumn
      columnId={lane.target}
      count={items.length}
      isDropTarget={isTarget}
      isHighlighted={lane.target === BoardColumn.READY_TO_BID}
      label={lane.label}
      note={lane.note}
    >
      <KanbanCards>
        {items.map((item) => (
          <BoardCard
            key={item.opportunity.id}
            item={item}
            moves={props.moves}
            showsColumn={lane.columns.length > 1}
          />
        ))}
        {isTarget ? <KanbanSlot key="slot" label={copy.dropHere} /> : null}
      </KanbanCards>
    </KanbanColumn>
  );
}

export function DiscardedLots(props: DiscardedLotsProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const items = props.moves.itemsIn(BoardColumn.DISCARDED);
  return (
    <>
      <Button
        icon={IconKind.STOP}
        isExpanded={isOpen}
        onClick={() => setIsOpen(true)}
        size={ButtonSize.SMALL}
        tone={ButtonTone.SECONDARY}
      >
        {discardedCountText(items.length)}
      </Button>
      <Sheet isOpen={isOpen} onOpenChange={setIsOpen} title={copy.discardedLots}>
        {items.length === 0 ? (
          <EmptyState
            icon={IconKind.STOP}
            text={copy.discardedEmptyText}
            title={copy.discardedEmpty}
            tone={EmptyTone.QUIET}
          />
        ) : (
          <KanbanCards>
            {items.map((item) => (
              <BoardCard
                key={item.opportunity.id}
                item={item}
                moves={props.moves}
                showsColumn={false}
              />
            ))}
          </KanbanCards>
        )}
      </Sheet>
    </>
  );
}

function BoardCard(props: BoardCardProps): ReactNode {
  const handle = useRef<HTMLButtonElement | null>(null);
  const opportunityId = props.item.opportunity.id;
  const { lot } = props.item.opportunity;
  const title = lotTitle(lot);
  const { verdict } = props.item.analysis.judgment;
  const current = props.moves.columnOf(props.item);
  const choose = (): void => {
    if (props.moves.drag.consumeDrag()) {
      return;
    }
    props.moves.toggleChooser(opportunityId);
  };
  const isDragged = props.moves.drag.draggedId() === opportunityId;
  return (
    <KanbanCard
      cardId={opportunityId}
      dragOffset={isDragged ? props.moves.drag.offset() : null}
      isBusy={props.moves.busyId() === opportunityId}
      isHighlighted={verdict === Verdict.WORTHWHILE}
    >
      <CoverLink href={lotPath(opportunityId)} label={title} />
      <Stack
        align={Alignment.END}
        direction={Direction.ROW}
        gap={Space.SMALL}
        justify={Justification.BETWEEN}
      >
        <Text isSingleLine size={TextSize.TINY} tone={TextTone.FAINT}>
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
        {title}
      </Paragraph>
      <Paragraph isNumeric size={TextSize.TINY}>
        {moneyOrDash(lot.priceInCents)}
      </Paragraph>
      {props.showsColumn ? (
        <Badge tone={BadgeTone.NEUTRAL}>{boardColumnLabel(current)}</Badge>
      ) : null}
      <StageDeadline stage={props.item.analysis.upcomingStage} />
      <HandleButton
        isExpanded={props.moves.chooserId() === opportunityId}
        label={moveCardLabel(title)}
        onClick={choose}
        onPointerDown={(event) => props.moves.drag.press(opportunityId, event)}
        ref={handle}
        tooltip={copy.move}
      />
      <AnchoredMenu
        anchor={handle}
        isOpen={props.moves.chooserId() === opportunityId}
        label={copy.moveTo}
        onClose={() => props.moves.closeChooser()}
      >
        {boardColumns()
          .filter((column) => column !== current)
          .map((column) => (
            <MenuAction key={column} onClick={() => props.moves.request(props.item, column)}>
              {boardColumnLabel(column)}
            </MenuAction>
          ))}
      </AnchoredMenu>
      <ProblemList problems={props.moves.problemsOf(opportunityId)} />
    </KanbanCard>
  );
}

function ReasonDialog(props: ReasonDialogProps): ReactNode {
  const pending = props.moves.pending();
  const item = props.items.find((each) => each.opportunity.id === pending?.opportunityId) ?? null;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (pending == null || item == null) {
      return;
    }
    await props.moves.move(item, pending.to, formText(form, 'reason'));
  };
  return (
    <ModalDialog
      isOpen={pending != null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.moves.closeReason();
        }
      }}
      title={pending == null ? copy.move : moveReasonQuestion(pending.to)}
    >
      <DialogForm
        actions={
          <>
            <Button onClick={() => props.moves.closeReason()} tone={ButtonTone.SECONDARY}>
              {copy.cancel}
            </Button>
            <Button isDisabled={props.moves.busyId() != null} isSubmit>
              {copy.move}
            </Button>
          </>
        }
        onSubmit={(event) => void submit(event)}
      >
        <TextField label={copy.reason} name="reason" />
        <ProblemList
          problems={pending == null ? [] : props.moves.problemsOf(pending.opportunityId)}
        />
      </DialogForm>
    </ModalDialog>
  );
}

type BoardLaneProps = {
  lane: BoardLane;
  moves: BoardMoves;
};

type DiscardedLotsProps = {
  moves: BoardMoves;
};

type BoardCardProps = {
  item: OpportunityListItem;
  moves: BoardMoves;
  showsColumn: boolean;
};

type ReasonDialogProps = {
  items: readonly OpportunityListItem[];
  moves: BoardMoves;
};

type BoardLanesProps = {
  items: readonly OpportunityListItem[];
  moves: BoardMoves;
};

type BoardPauseProps = {
  assumptions: BoardView['group']['assumptions'];
  groupId: string;
  onChanged: () => void;
};
