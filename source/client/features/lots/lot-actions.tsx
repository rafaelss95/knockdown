import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SelectionResultView } from '#source/contract/api';
import type { OpportunityListItem } from '#source/contract/shared';
import { archiveLots, classifyLots, restoreLots } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import {
  archivedDoneText,
  archiveText,
  archiveTitle,
  classificationTitle,
  classifiedText,
  copy,
  lotActionsLabel,
  restoredDoneText,
} from '#source/client/copy';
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
import { enumValue } from '#source/client/enums';
import { LotNames } from '#source/client/features/common/classified-lots';
import { formText, submittedForm } from '#source/client/forms';
import { lotTitle } from '#source/client/lot-summary';
import { PipelineColumn } from '#source/domain/pipeline';

const ClassifyForm = lazy(async () =>
  import('#source/client/features/lots/classify-form').then((module) => ({
    default: module.ClassifyForm,
  })),
);

export enum LotAction {
  ARCHIVE = 'archive',
  CLASSIFY = 'classify',
  RESTORE = 'restore',
}

const classifyColumns = [
  PipelineColumn.DISCOVERED,
  PipelineColumn.IN_ANALYSIS,
  PipelineColumn.DILIGENCE,
  PipelineColumn.READY_TO_BID,
  PipelineColumn.BID_PLACED,
] as const;

export function useLotActions(
  target: LotActionsTarget,
  items: readonly OpportunityListItem[],
): LotActions {
  const notify = useNotify();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [busyAction, setBusyAction] = useState<LotAction | null>(null);
  const [isClassifying, setIsClassifying] = useState(false);
  const [isArchiveAsked, setIsArchiveAsked] = useState(false);
  const opportunityIds = items.map((item) => item.opportunity.id);
  const lots = items.map((item) => ({
    id: item.opportunity.id,
    title: lotTitle(item.opportunity.lot),
  }));
  const activeLots = items.flatMap((item) =>
    item.archive == null
      ? [{ id: item.opportunity.id, title: lotTitle(item.opportunity.lot) }]
      : [],
  );
  const run = async (
    action: LotAction,
    send: () => Promise<SelectionResultView>,
    doneText: (count: number) => string,
  ): Promise<boolean> => {
    setProblems([]);
    setBusyAction(action);
    try {
      const result = await send();
      setProblems([]);
      setIsClassifying(false);
      notify(doneText(result.changedCount));
      target.onDone();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setBusyAction(null);
    }
  };
  const classify = async (to: PipelineColumn, reason: string): Promise<void> => {
    await run(
      LotAction.CLASSIFY,
      async () => classifyLots(target.groupId, { opportunityIds, reason, to }),
      (count) => classifiedText(to, count),
    );
  };
  const archive = async (): Promise<boolean> =>
    run(
      LotAction.ARCHIVE,
      async () =>
        archiveLots(
          target.groupId,
          activeLots.map((lot) => lot.id),
        ),
      archivedDoneText,
    );
  const submitClassification = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const to = enumValue(classifyColumns, formText(form, 'to'));
    if (to == null) {
      setProblems(['column']);
      return;
    }
    await classify(to, formText(form, 'reason'));
  };
  const feedback = (
    <>
      {isClassifying ? null : <ProblemList problems={problems} />}
      <AlertDialog
        isBusy={busyAction === LotAction.ARCHIVE}
        isOpen={isArchiveAsked}
        onCancel={() => setIsArchiveAsked(false)}
        onConfirm={async () => {
          const isDone = await archive();
          if (isDone) {
            setIsArchiveAsked(false);
          }
          return isDone;
        }}
        text={archiveText(activeLots.length)}
        title={archiveTitle(activeLots.length)}
      >
        <LotNames lots={activeLots} />
      </AlertDialog>
      <Dialog
        isOpen={isClassifying}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setIsClassifying(false);
            setProblems([]);
          }
        }}
        route="classify"
        title={classificationTitle(items.length)}
      >
        <ClassifyForm
          columns={classifyColumns.filter(
            (column) => items.length > 1 || column !== items[0]?.opportunity.pipelineColumn,
          )}
          isBusy={busyAction === LotAction.CLASSIFY}
          lots={lots}
          onCancel={() => setIsClassifying(false)}
          onSubmit={submitClassification}
          problems={problems}
        />
      </Dialog>
    </>
  );
  return {
    busyAction,
    feedback,
    handleArchive: () => setIsArchiveAsked(true),
    handleClassify: () => {
      setProblems([]);
      setIsClassifying(true);
    },
    handleRestore: () => {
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
          <MenuAction icon={KanbanIcon} onClick={actions.handleClassify}>
            {copy.pipeline.classify}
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

type LotActions = {
  readonly busyAction: LotAction | null;
  readonly feedback: ReactNode;
  readonly handleArchive: () => void;
  readonly handleClassify: () => void;
  readonly handleRestore: () => void;
};

export type LotActionsTarget = { readonly groupId: string; readonly onDone: () => void };

type LotMenuProps = { readonly item: OpportunityListItem; readonly target: LotActionsTarget };
