import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SelectionResultView } from '#source/contract/api';
import type { OpportunityListItem } from '#source/contract/shared';
import { archiveLots, classifyLots, restoreLots } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import {
  applyToSelectedText,
  archivedDoneText,
  classifiedText,
  copy,
  archiveText,
  archiveTitle,
  classificationTitle,
  pipelineColumnLabel,
  restoredDoneText,
  selectedLotsText,
} from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { Dialog, DialogCancel, DialogForm } from '#source/client/design-system/dialog';
import { Menu, MenuAction, MenuNote, MenuTriggerLook } from '#source/client/design-system/menu';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { ClassifiedLots } from '#source/client/features/common/classified-lots';
import { formText, submittedForm } from '#source/client/forms';
import { lotTitle } from '#source/client/lot-summary';
import { movesAskingReason, PipelineColumn } from '#source/domain/pipeline';

enum BatchAction {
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

export function SelectionActions(props: SelectionActionsProps): ReactNode {
  const notify = useNotify();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [busyAction, setBusyAction] = useState<BatchAction | null>(null);
  const [askedColumn, setAskedColumn] = useState<PipelineColumn | null>(null);
  const [isArchiveAsked, setIsArchiveAsked] = useState(false);
  const opportunityIds = props.chosenItems.map((item) => item.opportunity.id);
  const hasArchived = props.chosenItems.some((item) => item.archive != null);
  const isArchiveShown =
    props.chosenItems.length === 0 || props.chosenItems.some((item) => item.archive == null);
  const run = async (
    action: BatchAction,
    send: () => Promise<SelectionResultView>,
    doneText: (count: number) => string,
  ): Promise<boolean> => {
    setProblems([]);
    setBusyAction(action);
    try {
      const result = await send();
      setProblems([]);
      setAskedColumn(null);
      notify(doneText(result.changedCount));
      props.onDone();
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
      BatchAction.CLASSIFY,
      async () => classifyLots(props.groupId, { opportunityIds, reason, to }),
      (count) => classifiedText(to, count),
    );
  };
  const archive = async (): Promise<boolean> =>
    run(
      BatchAction.ARCHIVE,
      async () => archiveLots(props.groupId, opportunityIds),
      archivedDoneText,
    );
  const choose = (to: PipelineColumn): void => {
    if (isAskingReason(props.chosenItems, to)) {
      setProblems([]);
      setAskedColumn(to);
      return;
    }
    void classify(to, '');
  };
  const submitReason = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (askedColumn != null) {
      await classify(askedColumn, formText(form, 'reason'));
    }
  };
  return (
    <>
      <SelectionBar
        allChoice={props.allChoice}
        count={selectedLotsText(opportunityIds.length)}
        isShown={props.isShown}
      >
        {hasArchived ? null : (
          <Menu label={copy.pipeline.classify} look={MenuTriggerLook.PRIMARY}>
            <MenuNote>{applyToSelectedText(opportunityIds.length)}</MenuNote>
            {classifyColumns.map((column) => (
              <MenuAction key={column} onClick={() => choose(column)}>
                {pipelineColumnLabel(column)}
              </MenuAction>
            ))}
          </Menu>
        )}
        {isArchiveShown ? (
          <Button
            onClick={() => {
              if (opportunityIds.length === 0) {
                void archive();
                return;
              }
              setIsArchiveAsked(true);
            }}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.archive}
          </Button>
        ) : null}
        {hasArchived ? (
          <Button
            isBusy={busyAction === BatchAction.RESTORE}
            onClick={() =>
              void run(
                BatchAction.RESTORE,
                async () => restoreLots(props.groupId, opportunityIds),
                restoredDoneText,
              )
            }
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.restore}
          </Button>
        ) : null}
        {opportunityIds.length === 0 ? null : (
          <Button
            onClick={() => props.onClear()}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.action.clearSelection}
          </Button>
        )}
      </SelectionBar>
      {askedColumn == null ? <ProblemList problems={problems} /> : null}
      <AlertDialog
        isBusy={busyAction === BatchAction.ARCHIVE}
        isOpen={isArchiveAsked}
        onCancel={() => setIsArchiveAsked(false)}
        onConfirm={async () => {
          const isDone = await archive();
          if (isDone) {
            setIsArchiveAsked(false);
          }
          return isDone;
        }}
        text={archiveText(opportunityIds.length)}
        title={archiveTitle(opportunityIds.length)}
      />
      <Dialog
        isOpen={askedColumn != null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setAskedColumn(null);
            setProblems([]);
          }
        }}
        route="classify-reason"
        title={classificationTitle(props.chosenItems.length)}
      >
        <DialogForm
          actions={
            <>
              <DialogCancel onClick={() => setAskedColumn(null)} />
              <Button isBusy={busyAction === BatchAction.CLASSIFY} isSubmit>
                {copy.action.save}
              </Button>
            </>
          }
          onSubmit={submitReason}
        >
          {askedColumn == null ? null : (
            <ClassifiedLots
              column={askedColumn}
              lots={props.chosenItems.map((item) => ({
                id: item.opportunity.id,
                title: lotTitle(item.opportunity.lot),
              }))}
            />
          )}
          <TextField label={copy.common.reason} name="reason" />
          <ProblemList problems={problems} />
        </DialogForm>
      </Dialog>
    </>
  );
}

function isAskingReason(items: readonly OpportunityListItem[], to: PipelineColumn): boolean {
  return items.some((item) =>
    movesAskingReason[item.opportunity.pipelineColumn].some((column) => column === to),
  );
}

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };

type SelectionActionsProps = {
  allChoice: AllChoice | null;
  chosenItems: readonly OpportunityListItem[];
  groupId: string;
  isShown: boolean;
  onClear: () => void;
  onDone: () => void;
};
