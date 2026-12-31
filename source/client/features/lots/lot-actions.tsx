import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import { useLocation } from 'react-router';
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
import { useAskedValues, windowRoute } from '#source/client/design-system/window-route';
import { enumValue } from '#source/client/enums';
import { LotNames } from '#source/client/features/common/moved-lots';
import { formText, submittedForm } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { lotTitle } from '#source/client/lot-summary';
import { lotActionsLabel } from '#source/client/texts/group-labels';
import {
  archiveText,
  archiveTitle,
  archivedDoneText,
  moveLotsTitle,
  movedLotsText,
  restoredDoneText,
} from '#source/client/texts/selection-texts';
import { pageSearch } from '#source/client/window-routing';
import { WindowName } from '#source/contract/app-addresses';
import { FunnelColumn } from '#source/domain/funnel';
import { MAXIMUM_SELECTED_COUNT, SelectionProblem } from '#source/domain/lot-selection';

const MoveForm = lazy(async () => {
  const { MoveForm: shown } = await import('#source/client/features/lots/move-form');
  return { default: shown };
});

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

export function useLotActions(options: LotActionOptions): LotActions {
  const { groupId } = options;
  const flow = useActionFlow(options);
  return {
    feedback: <ActionFeedback flow={flow} groupId={groupId} />,
    isRestoring: flow.busyRequest?.action === LotAction.RESTORE,
    start: (request): void => {
      if (request.items.length > MAXIMUM_SELECTED_COUNT) {
        flow.refuse({ problems: [SelectionProblem.SELECTION], request });
        return;
      }
      switch (request.action) {
        case LotAction.ARCHIVE:
        case LotAction.MOVE:
          flow.refuse(emptyRefusal);
          flow.ask({ isOpen: true, request });
          return;
        case LotAction.RESTORE:
          flow
            .run(request, {
              doneText: restoredDoneText,
              send: (opportunityIds) => restoreLots(groupId, opportunityIds),
            })
            .catch(reportError);
      }
    },
  };
}

function useActionFlow({ items, onRefresh }: LotActionOptions): ActionFlow {
  const listSearch = pageSearch(useLocation().search);
  const notify = useNotify();
  const askedIds = useAskedValues(WindowName.MOVE);
  const [asked, setAsked] = useState(() => askedMove(askedIds ?? [], items, onRefresh));
  const [busyRequest, setBusyRequest] = useState<LotActionRequest | null>(null);
  const [refusal, setRefusal] = useState<Refusal>(emptyRefusal);
  const [shownSearch, setShownSearch] = useState(listSearch);
  if (shownSearch !== listSearch) {
    setShownSearch(listSearch);
    setAsked({ isOpen: false, request: asked.request });
    setRefusal(emptyRefusal);
  }
  const run = async (request: LotActionRequest, work: ActionWork): Promise<boolean> => {
    setRefusal(emptyRefusal);
    setBusyRequest(request);
    try {
      const result = await work.send(request.items.map((item) => item.opportunity.id));
      setAsked((current) => (current.request === request ? { isOpen: false, request } : current));
      notify(
        work.doneText(result.changedCount, result.keptCount),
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
  return {
    ask: setAsked,
    asked,
    busyRequest,
    handleClose: (): void => {
      setAsked({ isOpen: false, request: asked.request });
    },
    refusal,
    refuse: setRefusal,
    run,
  };
}

function askedMove(
  opportunityIds: ReadonlyArray<string>,
  items: ReadonlyArray<ListedLot>,
  onDone: () => void,
): AskedAction {
  const chosen = items.filter(
    ({ archive, opportunity }) => archive == null && opportunityIds.includes(opportunity.id),
  );
  const isOpen = chosen.length > 0 && chosen.length === opportunityIds.length;
  return isOpen
    ? { isOpen, request: { action: LotAction.MOVE, items: chosen, onDone } }
    : { isOpen, request: emptyRequest };
}

function ActionFeedback({ flow, groupId }: ActionFeedbackProps): ReactNode {
  const { asked, refusal } = flow;
  const isMoving = asked.isOpen && asked.request.action === LotAction.MOVE;
  const isRefusedInForm = isMoving && refusal.request === asked.request;
  return (
    <>
      <ProblemList problems={isRefusedInForm ? [] : refusal.problems} />
      <ArchiveDialog flow={flow} groupId={groupId} isOpen={asked.isOpen && !isMoving} />
      <MoveDialog
        flow={flow}
        groupId={groupId}
        isOpen={isMoving}
        problems={isRefusedInForm ? refusal.problems : []}
      />
    </>
  );
}

function ArchiveDialog({ flow, groupId, isOpen }: ArchiveDialogProps): ReactNode {
  const { request } = flow.asked;
  const lots = namedLots(request.items);
  return (
    <AlertDialog
      isBusy={flow.busyRequest === request}
      isOpen={isOpen}
      onCancel={flow.handleClose}
      onConfirm={() =>
        flow.run(request, {
          doneText: archivedDoneText,
          send: (opportunityIds) => archiveLots(groupId, opportunityIds),
        })
      }
      text={archiveText(lots.length)}
      title={archiveTitle(lots.length)}
    >
      <LotNames lots={lots} />
    </AlertDialog>
  );
}

function MoveDialog({ flow, groupId, isOpen, problems }: MoveDialogProps): ReactNode {
  const { request } = flow.asked;
  const { items } = request;
  const [firstItem, ...otherItems] = items;
  const lots = namedLots(items);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const to = enumValue(moveColumns, formText(form, 'to'));
    if (to == null) {
      flow.refuse({ problems: ['column'], request });
      return;
    }
    const reason = formText(form, 'reason');
    await flow.run(request, {
      doneText: (changedCount, keptCount) => movedLotsText(to, changedCount, keptCount),
      send: (opportunityIds) => moveLots(groupId, { opportunityIds, reason, to }),
    });
  };
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(isNowOpen) => {
        if (!isNowOpen) {
          flow.handleClose();
          flow.refuse(emptyRefusal);
        }
      }}
      route={windowRoute(WindowName.MOVE, ...lots.map((lot) => lot.id))}
      title={moveLotsTitle(lots.length)}
    >
      <MoveForm
        columns={moveColumns.filter(
          (column) => otherItems.length > 0 || column !== firstItem?.opportunity.funnelColumn,
        )}
        isBusy={flow.busyRequest === request}
        key={contentKey(lots)}
        lots={lots}
        onCancel={flow.handleClose}
        onSubmit={submit}
        problems={problems}
      />
    </Dialog>
  );
}

function namedLots(items: ReadonlyArray<ListedLot>): ReadonlyArray<NamedLot> {
  return items.map((item) => ({ id: item.opportunity.id, title: lotTitle(item.opportunity.lot) }));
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
          {moveLotsTitle(1)}
        </Menu.Action>
      ) : null}
      {item.archive == null ? (
        <Menu.Action
          icon={ArchiveIcon}
          onClick={() => {
            props.onAction(LotAction.ARCHIVE, item);
          }}
        >
          {archiveTitle(1)}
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

type ActionFeedbackProps = { flow: ActionFlow; groupId: string };

type ActionFlow = {
  ask: (asked: AskedAction) => void;
  asked: AskedAction;
  busyRequest: LotActionRequest | null;
  handleClose: () => void;
  refusal: Refusal;
  refuse: (refusal: Refusal) => void;
  run: (request: LotActionRequest, work: ActionWork) => Promise<boolean>;
};

type ActionWork = {
  doneText: (changedCount: number, keptCount: number) => string;
  send: (opportunityIds: ReadonlyArray<string>) => Promise<SelectionResultView>;
};

type ArchiveDialogProps = { flow: ActionFlow; groupId: string; isOpen: boolean };

type AskedAction = { isOpen: boolean; request: LotActionRequest };

export type LotActionHandler = (action: LotAction, item: ListedLot) => void;

type LotActionOptions = { groupId: string; items: ReadonlyArray<ListedLot>; onRefresh: () => void };

type LotActionRequest = { action: LotAction; items: ReadonlyArray<ListedLot>; onDone: () => void };

type LotActions = {
  feedback: ReactNode;
  isRestoring: boolean;
  start: (request: LotActionRequest) => void;
};

type LotMenuProps = { item: ListedLot; onAction: LotActionHandler };

type MoveDialogProps = {
  flow: ActionFlow;
  groupId: string;
  isOpen: boolean;
  problems: ReadonlyArray<string>;
};

type NamedLot = { id: string; title: string };

type Refusal = { problems: ReadonlyArray<string>; request: LotActionRequest };
