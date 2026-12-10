import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js';
import type { CardDrag } from '#source/client/parts/card-drag.ts';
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
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { createCardDrag } from '#source/client/parts/card-drag.ts';
import { MiniRuler } from '#source/client/parts/mini-ruler.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { StageDeadline } from '#source/client/parts/stage-deadline.tsx';
import { lotPath } from '#source/client/paths.ts';
import { verdictTone } from '#source/client/verdict-summary.ts';
import { boardColumns, manualMoveProblem } from '#source/domain/board.ts';

export function BoardScreen(): JSX.Element {
  const params = useParams();
  const view = createMemo(async () => loadBoard(params['groupId'] ?? ''));
  const moves = createBoardMoves(() => view().items);
  usePageTitle(() => view().group.name);
  return (
    <>
      <h1>{view().group.name}</h1>
      <p aria-live="polite" class="visually-hidden">
        {moves.announcement()}
      </p>
      <div class="board" data-dragging={moves.drag.draggedId() == null ? undefined : 'true'}>
        <For each={boardColumns()}>
          {(column) => (
            <section
              class="board-column"
              data-column={column}
              data-drop-target={moves.isDropTarget(column) ? 'true' : undefined}
            >
              <h2>{boardColumnLabel(column)}</h2>
              <p class="muted">{boardRuleLabel(column)}</p>
              <ul class="cards">
                <For each={moves.itemsIn(column)}>
                  {(item) => <BoardCard item={item} moves={moves} />}
                </For>
                <Show when={moves.isDropTarget(column)}>
                  <li aria-hidden="true" class="card-slot">
                    {copy.dropHere}
                  </li>
                </Show>
              </ul>
            </section>
          )}
        </For>
      </div>
    </>
  );
}

function BoardCard(props: BoardCardProps): JSX.Element {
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
      class="card"
      data-arrived={props.moves.arrivedId() === opportunityId() ? 'true' : undefined}
      data-card={opportunityId()}
      data-dragging={props.moves.drag.draggedId() === opportunityId() ? 'true' : undefined}
    >
      <div class="card-top">
        <a href={lotPath(opportunityId())}>{title()}</a>
        <button
          aria-expanded={props.moves.chooserId() === opportunityId() ? 'true' : 'false'}
          aria-label={moveCardLabel(title())}
          class="icon-button card-handle"
          onClick={choose}
          onPointerDown={(event) => props.moves.drag.press(opportunityId(), event)}
          type="button"
        >
          <svg aria-hidden="true" class="grip-icon" viewBox="0 0 24 24">
            <circle cx="9" cy="6" r="1.5" />
            <circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" />
            <circle cx="15" cy="18" r="1.5" />
          </svg>
        </button>
      </div>
      <p class="verdict-line">
        <span class="badge" data-tone={verdictTone(props.item.analysis.judgment.verdict)}>
          {verdictLabel(props.item.analysis.judgment.verdict)}
        </span>
      </p>
      <StageDeadline
        showsMissing={false}
        showsPrice={false}
        stage={props.item.analysis.upcomingStage}
      />
      <MiniRuler analysis={props.item.analysis} />
      <Show when={props.moves.chooserId() === opportunityId()}>
        <MoveChooser item={props.item} moves={props.moves} />
      </Show>
      <Show when={props.moves.pending()?.opportunityId === opportunityId()}>
        <ReasonForm item={props.item} moves={props.moves} />
      </Show>
      <ProblemList problems={props.moves.problemsOf(opportunityId())} />
    </li>
  );
}

function MoveChooser(props: BoardCardProps): JSX.Element {
  const fieldId = (): string => `move-to-${props.item.opportunity.id}`;
  const current = (): BoardColumn => props.moves.columnOf(props.item);
  const submit = (event: SubmitEvent): void => {
    const form = submittedForm(event);
    const to = enumValue(boardColumns(), formText(form, 'to'));
    if (to == null) {
      return;
    }
    props.moves.request(props.item, to);
  };
  return (
    <form class="card-form" onSubmit={submit}>
      <label for={fieldId()}>{copy.moveTo}</label>
      <select id={fieldId()} name="to">
        <For each={boardColumns().filter((column) => column !== current())}>
          {(column) => <option value={column}>{boardColumnLabel(column)}</option>}
        </For>
      </select>
      <div class="button-row">
        <button class="button" type="submit">
          {copy.move}
        </button>
        <button
          class="button button-quiet"
          onClick={() => props.moves.toggleChooser(props.item.opportunity.id)}
          type="button"
        >
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}

function ReasonForm(props: BoardCardProps): JSX.Element {
  const fieldId = (): string => `move-reason-${props.item.opportunity.id}`;
  const to = (): BoardColumn | null => props.moves.pending()?.to ?? null;
  let field: HTMLInputElement | null = null;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    const column = to();
    if (column == null) {
      return;
    }
    await props.moves.move(props.item, column, formText(form, 'reason'));
  };
  onSettled(() => {
    field?.focus();
  });
  return (
    <form class="card-form" onSubmit={submit}>
      <label for={fieldId()}>{moveReasonQuestion(to() ?? props.moves.columnOf(props.item))}</label>
      <input
        id={fieldId()}
        name="reason"
        ref={(element) => {
          field = element;
        }}
        type="text"
      />
      <div class="button-row">
        <button class="button" disabled={props.moves.busyId() != null} type="submit">
          {copy.move}
        </button>
        <button class="button button-quiet" onClick={props.moves.closeReason} type="button">
          {copy.cancel}
        </button>
      </div>
    </form>
  );
}

function createBoardMoves(items: () => readonly OpportunityListItem[]): BoardMoves {
  const [placedColumns, setPlacedColumns] = createSignal<ReadonlyMap<string, BoardColumn>>(
    new Map(),
  );
  const [pending, setPending] = createSignal<PendingMove | null>(null);
  const [chooserId, setChooserId] = createSignal<string | null>(null);
  const [busyId, setBusyId] = createSignal<string | null>(null);
  const [arrivedId, setArrivedId] = createSignal<string | null>(null);
  const [problems, setProblems] = createSignal<CardProblems | null>(null);
  const [announcement, setAnnouncement] = createSignal('');
  const columnOf = (item: OpportunityListItem): BoardColumn =>
    placedColumns().get(item.opportunity.id) ?? item.opportunity.boardColumn;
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
    const previous = placedColumns().get(opportunityId) ?? null;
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
  const drag = createCardDrag((opportunityId, column) => {
    const item = items().find((each) => each.opportunity.id === opportunityId);
    if (item == null || columnOf(item) === column) {
      return;
    }
    request(item, column);
  });
  return {
    announcement,
    arrivedId,
    busyId,
    chooserId,
    closeReason: () => {
      setPending(null);
      setProblems(null);
    },
    columnOf,
    drag,
    isDropTarget: (column) => {
      const opportunityId = drag.draggedId();
      const item = items().find((each) => each.opportunity.id === opportunityId);
      return item != null && drag.target() === column && columnOf(item) !== column;
    },
    itemsIn: (column) => items().filter((item) => columnOf(item) === column),
    move,
    pending,
    problemsOf: (opportunityId) => {
      const shown = problems();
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
