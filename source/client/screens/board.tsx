import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { CardDrag } from '#source/client/parts/card-drag.ts';
import type { BoardView } from '#source/contract/api.ts';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import type { BoardColumn } from '#source/domain/board.ts';
import { loadBoard } from '#source/client/api/groups.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import {
  boardColumnLabel,
  boardRuleLabel,
  copy,
  movedText,
  moveCardLabel,
  moveReasonQuestion,
  verdictLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formText, submittedForm } from '#source/client/forms.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { useCardDrag } from '#source/client/parts/card-drag.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { MiniRuler } from '#source/client/parts/mini-ruler.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { StageDeadline } from '#source/client/parts/stage-deadline.tsx';
import { lotPath } from '#source/client/paths.ts';
import { verdictTone } from '#source/client/verdict-summary.ts';
import { boardColumns, manualMoveProblem } from '#source/domain/board.ts';

export function BoardScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadBoard(groupId), groupId);
  usePageTitle(loaded.view?.group.name ?? null);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />}
      loaded={loaded}
    >
      {(view) => <BoardContent view={view} />}
    </Loaded>
  );
}

function BoardContent(props: BoardContentProps): ReactNode {
  const { view } = props;
  const moves = useBoardMoves(view.items);
  return (
    <>
      <h1>{view.group.name}</h1>
      <p aria-live="polite" className="visually-hidden">
        {moves.announcement()}
      </p>
      <div className="board" data-dragging={moves.drag.draggedId() == null ? undefined : 'true'}>
        {boardColumns().map((column) => (
          <section
            key={column}
            className="board-column"
            data-column={column}
            data-drop-target={moves.isDropTarget(column) ? 'true' : undefined}
          >
            <h2>{boardColumnLabel(column)}</h2>
            <p className="muted">{boardRuleLabel(column)}</p>
            <ul className="cards">
              {moves.itemsIn(column).map((item) => (
                <BoardCard key={item.opportunity.id} item={item} moves={moves} />
              ))}
              {moves.isDropTarget(column) ? (
                <li aria-hidden="true" className="card-slot">
                  {copy.dropHere}
                </li>
              ) : null}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function BoardCard(props: BoardCardProps): ReactNode {
  const opportunityId = (): string => props.item.opportunity.id;
  const title = (): string => lotTitle(props.item.opportunity.lot);
  const choose = (): void => {
    if (props.moves.drag.consumeDrag()) {
      return;
    }
    props.moves.toggleChooser(opportunityId());
  };
  return (
    <li
      aria-busy={props.moves.busyId() === opportunityId() ? 'true' : 'false'}
      className="card"
      data-arrived={props.moves.arrivedId() === opportunityId() ? 'true' : undefined}
      data-card={opportunityId()}
      data-dragging={props.moves.drag.draggedId() === opportunityId() ? 'true' : undefined}
    >
      <div className="card-top">
        <a href={lotPath(opportunityId())}>{title()}</a>
        <button
          aria-expanded={props.moves.chooserId() === opportunityId() ? 'true' : 'false'}
          aria-label={moveCardLabel(title())}
          className="icon-button card-handle"
          onClick={choose}
          onPointerDown={(event) => props.moves.drag.press(opportunityId(), event)}
          type="button"
        >
          <svg aria-hidden="true" className="grip-icon" viewBox="0 0 24 24">
            <circle cx="9" cy="6" r="1.5" />
            <circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" />
            <circle cx="15" cy="18" r="1.5" />
          </svg>
        </button>
      </div>
      <p className="verdict-line">
        <span className="badge" data-tone={verdictTone(props.item.analysis.judgment.verdict)}>
          {verdictLabel(props.item.analysis.judgment.verdict)}
        </span>
      </p>
      <StageDeadline
        showsMissing={false}
        showsPrice={false}
        stage={props.item.analysis.upcomingStage}
      />
      <MiniRuler analysis={props.item.analysis} />
      {props.moves.chooserId() === opportunityId() ? (
        <MoveChooser item={props.item} moves={props.moves} />
      ) : null}
      {props.moves.pending()?.opportunityId === opportunityId() ? (
        <ReasonForm item={props.item} moves={props.moves} />
      ) : null}
      <ProblemList problems={props.moves.problemsOf(opportunityId())} />
    </li>
  );
}

function MoveChooser(props: BoardCardProps): ReactNode {
  const fieldId = (): string => `move-to-${props.item.opportunity.id}`;
  const current = (): BoardColumn => props.moves.columnOf(props.item);
  const submit = (event: FormSubmit): void => {
    const form = submittedForm(event);
    const to = enumValue(boardColumns(), formText(form, 'to'));
    if (to == null) {
      return;
    }
    props.moves.request(props.item, to);
  };
  return (
    <form className="card-form" onSubmit={submit}>
      <label htmlFor={fieldId()}>{copy.moveTo}</label>
      <select id={fieldId()} name="to">
        {boardColumns()
          .filter((column) => column !== current())
          .map((column) => (
            <option key={column} value={column}>
              {boardColumnLabel(column)}
            </option>
          ))}
      </select>
      <div className="button-row">
        <button className="button" type="submit">
          {copy.move}
        </button>
        <button
          className="button button-quiet"
          onClick={() => props.moves.toggleChooser(props.item.opportunity.id)}
          type="button"
        >
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}

function ReasonForm(props: BoardCardProps): ReactNode {
  const fieldId = (): string => `move-reason-${props.item.opportunity.id}`;
  const to = (): BoardColumn | null => props.moves.pending()?.to ?? null;
  const field = useRef<HTMLInputElement | null>(null);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const column = to();
    if (column == null) {
      return;
    }
    await props.moves.move(props.item, column, formText(form, 'reason'));
  };
  useEffect(() => {
    field.current?.focus();
  }, []);
  return (
    <form className="card-form" onSubmit={submit}>
      <label htmlFor={fieldId()}>
        {moveReasonQuestion(to() ?? props.moves.columnOf(props.item))}
      </label>
      <input id={fieldId()} name="reason" ref={field} type="text" />
      <div className="button-row">
        <button className="button" disabled={props.moves.busyId() != null} type="submit">
          {copy.move}
        </button>
        <button
          className="button button-quiet"
          onClick={() => props.moves.closeReason()}
          type="button"
        >
          {copy.cancel}
        </button>
      </div>
    </form>
  );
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
    if (item == null || columnOf(item) === column) {
      return;
    }
    request(item, column);
  });
  return {
    announcement: () => announcement,
    arrivedId: () => arrivedId,
    busyId: () => busyId,
    chooserId: () => chooserId,
    closeReason: () => {
      setPending(null);
      setProblems(null);
    },
    columnOf,
    drag,
    isDropTarget: (column) => {
      const opportunityId = drag.draggedId();
      const item = items.find((each) => each.opportunity.id === opportunityId);
      return item != null && drag.target() === column && columnOf(item) !== column;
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

type BoardContentProps = {
  view: BoardView;
};

type BoardCardProps = {
  item: OpportunityListItem;
  moves: BoardMoves;
};

type BoardMoves = {
  announcement: () => string;
  arrivedId: () => string | null;
  busyId: () => string | null;
  chooserId: () => string | null;
  closeReason: () => void;
  columnOf: (item: OpportunityListItem) => BoardColumn;
  drag: CardDrag;
  isDropTarget: (column: BoardColumn) => boolean;
  itemsIn: (column: BoardColumn) => readonly OpportunityListItem[];
  move: (item: OpportunityListItem, to: BoardColumn, reason: string) => Promise<void>;
  pending: () => PendingMove | null;
  problemsOf: (opportunityId: string) => readonly string[];
  request: (item: OpportunityListItem, to: BoardColumn) => void;
  toggleChooser: (opportunityId: string) => void;
};

type CardProblems = {
  opportunityId: string;
  problems: readonly string[];
};

type PendingMove = {
  opportunityId: string;
  to: BoardColumn;
};
