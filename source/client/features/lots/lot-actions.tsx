import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SelectionResultView } from '#source/contract/api';
import type { OpportunityListItem } from '#source/contract/shared';
import { archiveLots, moveLots, restoreLots } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Dialog } from '#source/client/design-system/dialog';
import { ArchiveIcon, ArchiveRestoreIcon, KanbanIcon } from '#source/client/design-system/icon';
import {
  Menu,
  MenuAction,
  MenuAlignment,
  MenuTriggerLook,
} from '#source/client/design-system/menu';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import { enumValue } from '#source/client/enums';
import { LotNames } from '#source/client/features/common/moved-lots';
import { formText, submittedForm } from '#source/client/forms';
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

export function useLotActions(
  target: LotActionsTarget,
  items: readonly OpportunityListItem[],
): LotActions {
  const notify = useNotify();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [busyAction, setBusyAction] = useState<LotAction | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [isArchiveAsked, setIsArchiveAsked] = useState(false);
  const opportunityIds = items.map((item) => item.opportunity.id);
  const lots = items.map((item) => ({
    id: item.opportunity.id,
    title: lotTitle(item.opportunity.lot),
  }));
  const run = async (
    action: LotAction,
    send: () => Promise<SelectionResultView>,
    doneText: (changedCount: number, keptCount: number) => string,
  ): Promise<boolean> => {
    setProblems([]);
    setBusyAction(action);
    try {
      const result = await send();
      setProblems([]);
      setIsMoving(false);
      notify(
        doneText(result.changedCount, result.keptCount),
        result.changedCount === 0 ? Tone.NEUTRAL : Tone.SUCCESS,
      );
      target.onDone();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setBusyAction(null);
    }
  };
  const move = async (to: FunnelColumn, reason: string): Promise<void> => {
    await run(
      LotAction.MOVE,
      async () => moveLots(target.groupId, { opportunityIds, reason, to }),
      (changedCount, keptCount) => movedLotsText(to, changedCount, keptCount),
    );
  };
  const archive = async (): Promise<boolean> =>
    run(
      LotAction.ARCHIVE,
      async () => archiveLots(target.groupId, opportunityIds),
      archivedDoneText,
    );
  const submitMove = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const to = enumValue(moveColumns, formText(form, 'to'));
    if (to == null) {
      setProblems(['column']);
      return;
    }
    await move(to, formText(form, 'reason'));
  };
  const isRefusedAsTooMany = (): boolean => {
    if (opportunityIds.length <= MAXIMUM_SELECTED_COUNT) {
      return false;
    }
    setProblems([SelectionProblem.SELECTION]);
    return true;
  };
  const feedback = (
    <>
      {isMoving ? null : <ProblemList problems={problems} />}
      <AlertDialog
        isBusy={busyAction === LotAction.ARCHIVE}
        isOpen={isArchiveAsked}
        onCancel={() => {
          setIsArchiveAsked(false);
        }}
        onConfirm={async () => {
          const isDone = await archive();
          if (isDone) {
            setIsArchiveAsked(false);
          }
          return isDone;
        }}
        text={archiveText(lots.length)}
        title={archiveTitle(lots.length)}
      >
        <LotNames lots={lots} />
      </AlertDialog>
      <Dialog
        isOpen={isMoving}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setIsMoving(false);
            setProblems([]);
          }
        }}
        route="move"
        title={moveLotsTitle(items.length)}
      >
        <MoveForm
          columns={moveColumns.filter(
            (column) => items.length > 1 || column !== items[0]?.opportunity.funnelColumn,
          )}
          isBusy={busyAction === LotAction.MOVE}
          lots={lots}
          onCancel={() => {
            setIsMoving(false);
          }}
          onSubmit={submitMove}
          problems={problems}
        />
      </Dialog>
    </>
  );
  return {
    busyAction,
    feedback,
    handleArchive: () => {
      if (!isRefusedAsTooMany()) {
        setIsArchiveAsked(true);
      }
    },
    handleMove: () => {
      if (!isRefusedAsTooMany()) {
        setProblems([]);
        setIsMoving(true);
      }
    },
    handleRestore: () => {
      if (isRefusedAsTooMany()) {
        return;
      }
      void run(
        LotAction.RESTORE,
        async () => restoreLots(target.groupId, opportunityIds),
        restoredDoneText,
      );
    },
  };
}

export function LotMenu(props: LotMenuProps): ReactNode {
  const { item } = props;
  const actions = useLotActions(props.target, [item]);
  return (
    <>
      <Menu
        align={MenuAlignment.END}
        label={lotActionsLabel(lotTitle(item.opportunity.lot))}
        look={MenuTriggerLook.ICON}
        tooltip={copy.lot.actions}
      >
        {item.archive == null ? (
          <MenuAction icon={KanbanIcon} onClick={actions.handleMove}>
            {copy.funnel.move}
          </MenuAction>
        ) : null}
        {item.archive == null ? (
          <MenuAction icon={ArchiveIcon} onClick={actions.handleArchive}>
            {copy.action.archive}
          </MenuAction>
        ) : (
          <MenuAction icon={ArchiveRestoreIcon} onClick={actions.handleRestore}>
            {copy.action.restore}
          </MenuAction>
        )}
      </Menu>
      {actions.feedback}
    </>
  );
}

export type LotActions = {
  busyAction: LotAction | null;
  feedback: ReactNode;
  handleArchive: () => void;
  handleMove: () => void;
  handleRestore: () => void;
};

export type LotActionsTarget = { groupId: string; onDone: () => void };

type LotMenuProps = { item: OpportunityListItem; target: LotActionsTarget };
