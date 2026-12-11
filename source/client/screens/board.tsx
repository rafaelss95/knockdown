import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { CardDrag } from '#source/client/parts/card-drag.ts';
import type { BoardView } from '#source/contract/api.ts';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import { loadBoard } from '#source/client/api/groups.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import {
  boardColumnLabel,
  boardRuleLabel,
  boardSummaryText,
  copy,
  discardedCountText,
  lotNumberText,
  movedText,
  moveCardLabel,
  moveReasonQuestion,
  verdictLabel,
} from '#source/client/copy.ts';
import { moneyOrDash } from '#source/client/format.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Button, ButtonSize, ButtonTone, HandleButton } from '#source/client/parts/button.tsx';
import { useCardDrag } from '#source/client/parts/card-drag.ts';
import { ModalDialog, Sheet } from '#source/client/parts/dialog.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { TextField } from '#source/client/parts/fields/text-field.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { NewLotDialog } from '#source/client/parts/new-lot-dialog.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { StageDeadline } from '#source/client/parts/stage-deadline.tsx';
import { TargetDialog } from '#source/client/parts/target-dialog.tsx';
import { TriageRules } from '#source/client/parts/triage-rules.tsx';
import { verdictIcon } from '#source/client/parts/verdict-badge.tsx';
import { lotPath } from '#source/client/paths.ts';
import { verdictTone } from '#source/client/verdict-summary.ts';
import { BoardColumn, boardColumns, manualMoveProblem } from '#source/domain/board.ts';
import { Verdict } from '#source/domain/verdict.ts';

const MENU_OFFSET_IN_PIXELS = 6;
const cardTransition = { duration: 0.18, ease: 'easeOut' } as const;
const liftedCard = { opacity: 1, rotate: 2, scale: 1.04 } as const;
const restingCard = { opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 } as const;
const followTransition = { ...cardTransition, x: { duration: 0 }, y: { duration: 0 } } as const;
const settleSpring = { damping: 28, stiffness: 420, type: 'spring' } as const;
const settleTransition = { ...cardTransition, x: settleSpring, y: settleSpring } as const;
const boardLanes: readonly BoardLane[] = [
  {
    columns: [BoardColumn.DISCOVERED],
    label: copy.laneTriage,
    note: boardRuleLabel(BoardColumn.DISCOVERED),
    target: BoardColumn.DISCOVERED,
  },
  {
    columns: [BoardColumn.IN_ANALYSIS, BoardColumn.DILIGENCE],
    label: copy.laneAnalysis,
    note: copy.laneAnalysisNote,
    target: BoardColumn.IN_ANALYSIS,
  },
  {
    columns: [BoardColumn.READY_TO_BID],
    label: copy.laneReady,
    note: boardRuleLabel(BoardColumn.READY_TO_BID),
    target: BoardColumn.READY_TO_BID,
  },
  {
    columns: [BoardColumn.BID_PLACED, BoardColumn.WON],
    label: copy.laneBid,
    note: copy.laneBidNote,
    target: BoardColumn.BID_PLACED,
  },
];
const discardedLane: BoardLane = {
  columns: [BoardColumn.DISCARDED],
  label: copy.discardedLots,
  note: boardRuleLabel(BoardColumn.DISCARDED),
  target: BoardColumn.DISCARDED,
};

export function BoardScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadBoard(groupId), groupId);
  const handleChanged = loaded.reload;
  usePageTitle(copy.triage);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />}
      loaded={loaded}
    >
      {(view) => <BoardContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </Loaded>
  );
}

function BoardContent(props: BoardContentProps): ReactNode {
  const { view } = props;
  const moves = useBoardMoves(view.items);
  const isPaused = view.group.assumptions.targetReturnInBasisPoints == null;
  return (
    <>
      <PageHeader
        actions={
          <>
            <DiscardedLots moves={moves} />
            <NewLotDialog
              groupId={props.groupId}
              triggerSize={ButtonSize.SMALL}
              triggerTone={ButtonTone.SECONDARY}
            />
            <TriageRules groupId={props.groupId} />
          </>
        }
        subtitle={boardSummaryText(view.items.length, boardLanes.length)}
        title={copy.triage}
      />
      {isPaused ? (
        <p className="pause-strip">
          <Icon kind={IconKind.PAUSE} />
          <span className="pause-text">{copy.boardPaused}</span>
          <TargetDialog
            assumptions={view.group.assumptions}
            groupId={props.groupId}
            onView={() => props.onChanged()}
            triggerTone={ButtonTone.TEXT}
          />
        </p>
      ) : null}
      <p aria-live="polite" className="visually-hidden">
        {moves.announcement()}
      </p>
      <div className="board" data-dragging={moves.drag.draggedId() == null ? undefined : 'true'}>
        {boardLanes.map((lane) => (
          <BoardLaneSection key={lane.target} lane={lane} moves={moves} />
        ))}
      </div>
      <ReasonDialog items={view.items} moves={moves} />
    </>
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

function DiscardedLots(props: DiscardedLotsProps): ReactNode {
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

function laneOf(column: BoardColumn): BoardLane {
  return boardLanes.find((lane) => lane.columns.includes(column)) ?? discardedLane;
}

function useBoardMoves(items: readonly OpportunityListItem[]): BoardMoves {
  const [placedColumns, setPlacedColumns] = useState<ReadonlyMap<string, BoardColumn>>(new Map());
  const [pending, setPending] = useState<PendingMove | null>(null);
  const [chooserId, setChooserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [arrivedId, setArrivedId] = useState<string | null>(null);
  const [problems, setProblems] = useState<CardProblems | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const columnOf = (item: OpportunityListItem): BoardColumn =>
    placedColumns.get(item.opportunity.id) ?? item.opportunity.boardColumn;
  const place = (opportunityId: string, column: BoardColumn | null): void => {
    setPlacedColumns((columns) => {
      const next = new Map(columns);
      if (column == null) {
        next.delete(opportunityId);
        return next;
      }
      next.set(opportunityId, column);
      return next;
    });
  };
  const move = async (
    item: OpportunityListItem,
    to: BoardColumn,
    reason: string,
  ): Promise<void> => {
    const opportunityId = item.opportunity.id;
    const problem = manualMoveProblem(columnOf(item), to, reason);
    if (problem != null) {
      setProblems({ opportunityId, problems: [problem] });
      return;
    }
    const previous = placedColumns.get(opportunityId) ?? null;
    setProblems(null);
    setPending(null);
    setChooserId(null);
    setBusyId(opportunityId);
    place(opportunityId, to);
    setArrivedId(opportunityId);
    try {
      const view = await moveCard(opportunityId, { reason, to });
      const column = view.opportunity.boardColumn;
      place(opportunityId, column);
      setAnnouncement(movedText(lotTitle(item.opportunity.lot), column));
    } catch (error) {
      place(opportunityId, previous);
      setArrivedId(null);
      setProblems({ opportunityId, problems: problemsOf(error) });
    } finally {
      setBusyId(null);
    }
  };
  const request = (item: OpportunityListItem, to: BoardColumn): void => {
    const problem = manualMoveProblem(columnOf(item), to, '');
    if (problem == null) {
      void move(item, to, '');
      return;
    }
    setChooserId(null);
    setProblems(null);
    setPending({ opportunityId: item.opportunity.id, to });
  };
  const drag = useCardDrag((opportunityId, column) => {
    const item = items.find((each) => each.opportunity.id === opportunityId);
    if (item == null || laneOf(columnOf(item)).target === column) {
      return;
    }
    request(item, column);
  });
  return {
    announcement: () => announcement,
    arrivedId: () => arrivedId,
    busyId: () => busyId,
    chooserId: () => chooserId,
    closeChooser: () => {
      setChooserId(null);
    },
    closeReason: () => {
      setPending(null);
      setProblems(null);
    },
    columnOf,
    drag,
    isDropTarget: (column, laneColumns) => {
      const opportunityId = drag.draggedId();
      const item = items.find((each) => each.opportunity.id === opportunityId);
      return item != null && drag.target() === column && !laneColumns.includes(columnOf(item));
    },
    itemsIn: (column) => items.filter((item) => columnOf(item) === column),
    move,
    pending: () => pending,
    problemsOf: (opportunityId) => {
      const shown = problems;
      return shown?.opportunityId === opportunityId ? shown.problems : [];
    },
    request,
    toggleChooser: (opportunityId) => {
      setPending(null);
      setProblems(null);
      setChooserId((current) => (current === opportunityId ? null : opportunityId));
    },
  };
}

type BoardLane = {
  columns: readonly BoardColumn[];
  label: string;
  note: string;
  target: BoardColumn;
};

type BoardLaneProps = {
  lane: BoardLane;
  moves: BoardMoves;
};

type DiscardedLotsProps = {
  moves: BoardMoves;
};

type BoardContentProps = {
  groupId: string;
  onChanged: () => void;
  view: BoardView;
};

type BoardCardProps = {
  item: OpportunityListItem;
  moves: BoardMoves;
  showsColumn: boolean;
};

type BoardMoves = {
  announcement: () => string;
  arrivedId: () => string | null;
  busyId: () => string | null;
  chooserId: () => string | null;
  closeChooser: () => void;
  closeReason: () => void;
  columnOf: (item: OpportunityListItem) => BoardColumn;
  drag: CardDrag;
  isDropTarget: (column: BoardColumn, laneColumns: readonly BoardColumn[]) => boolean;
  itemsIn: (column: BoardColumn) => readonly OpportunityListItem[];
  move: (item: OpportunityListItem, to: BoardColumn, reason: string) => Promise<void>;
  pending: () => PendingMove | null;
  problemsOf: (opportunityId: string) => readonly string[];
  request: (item: OpportunityListItem, to: BoardColumn) => void;
  toggleChooser: (opportunityId: string) => void;
};

type ReasonDialogProps = {
  items: readonly OpportunityListItem[];
  moves: BoardMoves;
};

type CardProblems = {
  opportunityId: string;
  problems: readonly string[];
};

type PendingMove = {
  opportunityId: string;
  to: BoardColumn;
};
