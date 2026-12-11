import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { AnimatePresence, motion } from 'motion/react';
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
import {
  Button,
  ButtonSize,
  ButtonTone,
  HandleButton,
} from '#source/client/design-system/button.tsx';
import { ModalDialog, Sheet } from '#source/client/design-system/dialog.tsx';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { boardLanes } from '#source/client/features/board/board-moves.ts';
import { StageDeadline } from '#source/client/features/board/stage-deadline.tsx';
import { TargetForm } from '#source/client/features/common/target-form.tsx';
import { verdictIcon } from '#source/client/features/common/verdict-badge.tsx';
import { moneyOrDash } from '#source/client/format.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { lotPath } from '#source/client/paths.ts';
import { verdictTone } from '#source/client/verdict-summary.ts';
import { BoardColumn, boardColumns } from '#source/domain/board.ts';
import { Verdict } from '#source/domain/verdict.ts';

const MENU_OFFSET_IN_PIXELS = 6;
const cardTransition = { duration: 0.18, ease: 'easeOut' } as const;
const liftedCard = { opacity: 1, rotate: 2, scale: 1.04 } as const;
const restingCard = { opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 } as const;
const followTransition = { ...cardTransition, x: { duration: 0 }, y: { duration: 0 } } as const;
const settleSpring = { damping: 28, stiffness: 420, type: 'spring' } as const;
const settleTransition = { ...cardTransition, x: settleSpring, y: settleSpring } as const;

export function BoardLanes(props: BoardLanesProps): ReactNode {
  return (
    <>
      <p aria-live="polite" className="visually-hidden">
        {props.moves.announcement()}
      </p>
      <div
        className="board"
        data-dragging={props.moves.drag.draggedId() == null ? undefined : 'true'}
      >
        {boardLanes.map((lane) => (
          <BoardLaneSection key={lane.target} lane={lane} moves={props.moves} />
        ))}
      </div>
      <ReasonDialog items={props.items} moves={props.moves} />
    </>
  );
}

export function BoardPause(props: BoardPauseProps): ReactNode {
  return (
    <p className="pause-strip">
      <Icon kind={IconKind.PAUSE} />
      <span className="pause-text">{copy.boardPaused}</span>
      <TargetForm
        assumptions={props.assumptions}
        groupId={props.groupId}
        onView={() => props.onChanged()}
        triggerTone={ButtonTone.TEXT}
      />
    </p>
  );
}

function BoardLaneSection(props: BoardLaneProps): ReactNode {
  const { lane } = props;
  const items = lane.columns.flatMap((column) => props.moves.itemsIn(column));
  const isTarget = props.moves.isDropTarget(lane.target, lane.columns);
  return (
    <section
      className="board-column"
      data-column={lane.target}
      data-drop-target={isTarget ? 'true' : undefined}
    >
      <header className="board-column-head">
        <div className="board-column-line">
          <h2 className="board-column-name">{lane.label}</h2>
          <span className="board-column-count">{items.length}</span>
        </div>
        <p className="board-column-rule">{lane.note}</p>
      </header>
      <ul className="cards">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <BoardCard
              key={item.opportunity.id}
              item={item}
              moves={props.moves}
              showsColumn={lane.columns.length > 1}
            />
          ))}
          {isTarget ? (
            <motion.li
              animate={{ opacity: 1 }}
              aria-hidden="true"
              className="card-slot"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="slot"
              transition={cardTransition}
            >
              {copy.dropHere}
            </motion.li>
          ) : null}
        </AnimatePresence>
      </ul>
    </section>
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
          <ul className="cards">
            {items.map((item) => (
              <BoardCard
                key={item.opportunity.id}
                item={item}
                moves={props.moves}
                showsColumn={false}
              />
            ))}
          </ul>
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
  const isChoosing = props.moves.chooserId() === opportunityId;
  const choose = (): void => {
    if (props.moves.drag.consumeDrag()) {
      return;
    }
    props.moves.toggleChooser(opportunityId);
  };
  const isDragged = props.moves.drag.draggedId() === opportunityId;
  return (
    <motion.li
      animate={isDragged ? { ...liftedCard, ...props.moves.drag.offset() } : restingCard}
      aria-busy={props.moves.busyId() === opportunityId ? 'true' : 'false'}
      className="card"
      data-card={opportunityId}
      data-dragging={isDragged ? 'true' : undefined}
      data-tone={verdict === Verdict.WORTHWHILE ? 'profit' : undefined}
      exit={{ opacity: 0, scale: 0.96 }}
      initial={{ opacity: 0, scale: 0.96 }}
      layout="position"
      transition={isDragged ? followTransition : settleTransition}
    >
      <a className="card-link" href={lotPath(opportunityId)}>
        <span className="card-top">
          <span className="card-number">{lotNumberText(lot.sourceIdentifier)}</span>
          <span className="card-verdict" data-tone={verdictTone(verdict)}>
            <Icon kind={verdictIcon(verdict)} />
            {verdictLabel(verdict)}
          </span>
        </span>
        <span className="card-title">{title}</span>
        <span className="card-price">{moneyOrDash(lot.priceInCents)}</span>
        {props.showsColumn ? <span className="card-stage">{boardColumnLabel(current)}</span> : null}
      </a>
      <StageDeadline
        showsMissing={false}
        showsPrice={false}
        stage={props.item.analysis.upcomingStage}
      />
      <HandleButton
        isExpanded={isChoosing}
        label={moveCardLabel(title)}
        onClick={choose}
        onPointerDown={(event) => props.moves.drag.press(opportunityId, event)}
        ref={handle}
        tooltip={copy.move}
      />
      <Menu.Root
        modal={false}
        onOpenChange={(isOpen, details) => {
          if (isOpen || handle.current?.contains(eventTarget(details.event)) === true) {
            return;
          }
          props.moves.closeChooser();
        }}
        open={isChoosing}
      >
        <Menu.Portal>
          <Menu.Positioner
            align="end"
            anchor={handle}
            className="menu-positioner"
            sideOffset={MENU_OFFSET_IN_PIXELS}
          >
            <Menu.Popup aria-label={copy.moveTo} className="menu-panel">
              <p className="menu-label">{copy.moveTo}</p>
              {boardColumns()
                .filter((column) => column !== current)
                .map((column) => (
                  <Menu.Item
                    className="menu-item"
                    key={column}
                    onClick={() => props.moves.request(props.item, column)}
                  >
                    {boardColumnLabel(column)}
                  </Menu.Item>
                ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <ProblemList problems={props.moves.problemsOf(opportunityId)} />
    </motion.li>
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
      <form className="dialog-form" onSubmit={submit}>
        <TextField label={copy.reason} name="reason" />
        <ProblemList
          problems={pending == null ? [] : props.moves.problemsOf(pending.opportunityId)}
        />
        <div className="dialog-actions">
          <Button onClick={() => props.moves.closeReason()} tone={ButtonTone.SECONDARY}>
            {copy.cancel}
          </Button>
          <Button isDisabled={props.moves.busyId() != null} isSubmit>
            {copy.move}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

function eventTarget(event: Event | undefined): Node | null {
  const target = event?.target;
  return target instanceof Node ? target : null;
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
