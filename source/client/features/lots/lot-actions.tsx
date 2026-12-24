import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SelectionResultView } from '#source/contract/api';
import type { ListedLot } from '#source/contract/shared';
import { archiveLots, moveLots, restoreLots } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Dialog } from '#source/client/design-system/dialog';
import { ArchiveIcon, ArchiveRestoreIcon, KanbanIcon } from '#source/client/design-system/icon';
import { Menu, MenuAlignment, MenuTriggerLook } from '#source/client/design-system/menu';
import { noop } from '#source/client/design-system/noop';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import { enumValue } from '#source/client/enums';
import { LotNames } from '#source/client/features/common/moved-lots';
import { formText, submittedForm } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { lotTitle } from '#source/client/lot-summary';
import { lotActionsLabel } from '#source/client/texts/group-labels';
import {
  archivedDoneText,
  archiveText,
  archiveTitle,
  moveLotsTitle,
  movedLotsText,
  restoredDoneText,
} from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { MAXIMUM_SELECTED_COUNT, SelectionProblem } from '#source/domain/lot-selection';

const MoveForm = lazy(async () =>
  import('#source/client/features/lots/move-form').then((module) => ({ default: module.MoveForm })),
);

export enum LotAction {
  ARCHIVE = 'archive',
  MOVE = 'move',
  RESTORE = 'restore',
}

const moveColumns = [
  FunnelColumn.DISCOVERED,
  FunnelColumn.IN_ANALYSIS,
  FunnelColumn.DILIGENCE,
  FunnelColumn.READY_TO_BID,
  FunnelColumn.BID_PLACED,
] as const;
const emptyRequest: LotActionRequest = { action: LotAction.MOVE, items: [], onDone: noop };
const emptyRefusal: Refusal = { problems: [], request: emptyRequest };

export function useLotActions(groupId: string, listSearch: string): LotActions {
  const notify = useNotify();
  const [asked, setAsked] = useState<AskedAction>({ isOpen: false, request: emptyRequest });
  const [busyRequest, setBusyRequest] = useState<LotActionRequest | null>(null);
  const [refusal, setRefusal] = useState<Refusal>(emptyRefusal);
  const [shownSearch, setShownSearch] = useState(listSearch);
  if (shownSearch !== listSearch) {
    setShownSearch(listSearch);
    setAsked({ isOpen: false, request: asked.request });
    setRefusal(emptyRefusal);
  }
  const { items } = asked.request;
  const lots = items.map((item) => ({
    id: item.opportunity.id,
    title: lotTitle(item.opportunity.lot),
  }));
  const isAskedBusy = busyRequest === asked.request;
  const isMoving = asked.isOpen && asked.request.action === LotAction.MOVE;
  const isRefusedInForm = isMoving && refusal.request === asked.request;
  const run = async (
    request: LotActionRequest,
    send: (opportunityIds: readonly string[]) => Promise<SelectionResultView>,
    doneText: (changedCount: number, keptCount: number) => string,
  ): Promise<boolean> => {
    setRefusal(emptyRefusal);
    setBusyRequest(request);
    try {
      const result = await send(request.items.map((item) => item.opportunity.id));
      setAsked((current) => (current.request === request ? { isOpen: false, request } : current));
      notify(
        doneText(result.changedCount, result.keptCount),
        result.changedCount === 0 ? Tone.NEUTRAL : Tone.SUCCESS,
      );
      request.onDone();
      return true;
    } catch (error) {
      setRefusal({ problems: problemsOf(error), request });
      return false;
    } finally {
      setBusyRequest((current) => (current === request ? null : current));
    }
  };
  const start = (request: LotActionRequest): void => {
    if (request.items.length > MAXIMUM_SELECTED_COUNT) {
      setRefusal({ problems: [SelectionProblem.SELECTION], request });
      return;
    }
    switch (request.action) {
      case LotAction.ARCHIVE:
      case LotAction.MOVE:
        setRefusal(emptyRefusal);
        setAsked({ isOpen: true, request });
        return;
      case LotAction.RESTORE:
        void run(
          request,
          async (opportunityIds) => restoreLots(groupId, opportunityIds),
          restoredDoneText,
        );
    }
  };
  const close = (): void => {
    setAsked({ isOpen: false, request: asked.request });
  };
  const submitMove = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const to = enumValue(moveColumns, formText(form, 'to'));
    if (to == null) {
      setRefusal({ problems: ['column'], request: asked.request });
      return;
    }
    const reason = formText(form, 'reason');
    await run(
      asked.request,
      async (opportunityIds) => moveLots(groupId, { opportunityIds, reason, to }),
      (changedCount, keptCount) => movedLotsText(to, changedCount, keptCount),
    );
  };
  const feedback = (
    <>
      <ProblemList problems={isRefusedInForm ? [] : refusal.problems} />
      <AlertDialog
        isBusy={isAskedBusy}
        isOpen={asked.isOpen && !isMoving}
        onCancel={close}
        onConfirm={async () =>
          run(
            asked.request,
            async (opportunityIds) => archiveLots(groupId, opportunityIds),
            archivedDoneText,
          )
        }
        text={archiveText(lots.length)}
        title={archiveTitle(lots.length)}
      >
        <LotNames lots={lots} />
      </AlertDialog>
      <Dialog
        isOpen={isMoving}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            close();
            setRefusal(emptyRefusal);
          }
        }}
        route="move"
        title={moveLotsTitle(lots.length)}
      >
        <MoveForm
          columns={moveColumns.filter(
            (column) => items.length > 1 || column !== items[0]?.opportunity.funnelColumn,
          )}
          isBusy={isAskedBusy}
          key={contentKey(lots)}
          lots={lots}
          onCancel={close}
          onSubmit={submitMove}
          problems={isRefusedInForm ? refusal.problems : []}
        />
      </Dialog>
    </>
  );
  return { feedback, isRestoring: busyRequest?.action === LotAction.RESTORE, start };
}

export function LotMenu(props: LotMenuProps): ReactNode {
  const { item } = props;
  return (
    <Menu.Root
      align={MenuAlignment.END}
      label={lotActionsLabel(lotTitle(item.opportunity.lot))}
      look={MenuTriggerLook.ICON}
      tooltip={copy.lot.actions}
    >
      {item.archive == null ? (
        <Menu.Action
          icon={KanbanIcon}
          onClick={() => {
            props.onAction(LotAction.MOVE, item);
          }}
        >
          {copy.funnel.move}
        </Menu.Action>
      ) : null}
      {item.archive == null ? (
        <Menu.Action
          icon={ArchiveIcon}
          onClick={() => {
            props.onAction(LotAction.ARCHIVE, item);
          }}
        >
          {copy.action.archive}
        </Menu.Action>
      ) : (
        <Menu.Action
          icon={ArchiveRestoreIcon}
          onClick={() => {
            props.onAction(LotAction.RESTORE, item);
          }}
        >
          {copy.action.restore}
        </Menu.Action>
      )}
    </Menu.Root>
  );
}

type AskedAction = { isOpen: boolean; request: LotActionRequest };

export type LotActionHandler = (action: LotAction, item: ListedLot) => void;

type LotActionRequest = { action: LotAction; items: readonly ListedLot[]; onDone: () => void };

type LotActions = {
  feedback: ReactNode;
  isRestoring: boolean;
  start: (request: LotActionRequest) => void;
};

type LotMenuProps = { item: ListedLot; onAction: LotActionHandler };

type Refusal = { problems: readonly string[]; request: LotActionRequest };
