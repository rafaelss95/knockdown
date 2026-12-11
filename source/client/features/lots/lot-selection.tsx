import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import { archiveLots, classifyLots } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import {
  applyToSelectedText,
  archivedDoneText,
  classifiedText,
  copy,
  moveReasonQuestion,
  pipelineColumnLabel,
  selectedLotsText,
} from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { Dialog, DialogForm } from '#source/client/design-system/dialog';
import { Menu, MenuAction, MenuNote, MenuTriggerLook } from '#source/client/design-system/menu';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { formText, submittedForm } from '#source/client/forms';
import { ManualMoveProblem, PipelineColumn } from '#source/domain/pipeline';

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
  const [isBusy, setIsBusy] = useState(false);
  const [askedColumn, setAskedColumn] = useState<PipelineColumn | null>(null);
  const opportunityIds = [...props.chosenIds];
  const finish = (text: string): void => {
    setProblems([]);
    setAskedColumn(null);
    notify(text);
    props.onDone();
  };
  const classify = async (to: PipelineColumn, reason: string): Promise<void> => {
    setIsBusy(true);
    try {
      const result = await classifyLots(props.groupId, { opportunityIds, reason, to });
      finish(classifiedText(to, result.changedCount));
    } catch (error) {
      const found = problemsOf(error);
      const isAsking = found.includes(ManualMoveProblem.REASON_REQUIRED) && askedColumn == null;
      setAskedColumn(isAsking ? to : askedColumn);
      setProblems(isAsking ? [] : found);
    } finally {
      setIsBusy(false);
    }
  };
  const archive = async (): Promise<void> => {
    setIsBusy(true);
    try {
      const result = await archiveLots(props.groupId, opportunityIds);
      finish(archivedDoneText(result.changedCount));
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setIsBusy(false);
    }
  };
  const submitReason = (event: FormSubmit): void => {
    const form = submittedForm(event);
    if (askedColumn != null) {
      void classify(askedColumn, formText(form, 'reason'));
    }
  };
  return (
    <>
      <SelectionBar count={selectedLotsText(opportunityIds.length)}>
        <Menu label={copy.classify} look={MenuTriggerLook.PRIMARY}>
          <MenuNote>{applyToSelectedText(opportunityIds.length)}</MenuNote>
          {classifyColumns.map((column) => (
            <MenuAction key={column} onClick={() => void classify(column, '')}>
              {pipelineColumnLabel(column)}
            </MenuAction>
          ))}
        </Menu>
        <Button
          isBusy={isBusy}
          onClick={() => void archive()}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.archive}
        </Button>
        <Button onClick={() => props.onClear()} size={ButtonSize.SMALL} tone={ButtonTone.SECONDARY}>
          {copy.clearSelection}
        </Button>
      </SelectionBar>
      {askedColumn == null ? <ProblemList problems={problems} /> : null}
      <Dialog
        isOpen={askedColumn != null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setAskedColumn(null);
            setProblems([]);
          }
        }}
        route="classify-reason"
        title={askedColumn == null ? copy.move : moveReasonQuestion(askedColumn)}
      >
        <DialogForm
          actions={
            <>
              <Button onClick={() => setAskedColumn(null)} tone={ButtonTone.SECONDARY}>
                {copy.cancel}
              </Button>
              <Button isBusy={isBusy} isSubmit>
                {copy.move}
              </Button>
            </>
          }
          onSubmit={submitReason}
        >
          <TextField label={copy.reason} name="reason" />
          <ProblemList problems={problems} />
        </DialogForm>
      </Dialog>
    </>
  );
}

type SelectionActionsProps = {
  chosenIds: ReadonlySet<string>;
  groupId: string;
  onClear: () => void;
  onDone: () => void;
};
