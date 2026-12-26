import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { ImportOutcome } from '#source/client/list-import-job';
import type { ImportResultView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { FigureList } from '#source/client/design-system/figure-list';
import { FileField } from '#source/client/design-system/file-field';
import { Space, Stack } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { ProgressBar } from '#source/client/design-system/progress-bar';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { contentKey } from '#source/client/keys';
import { ImportEnd, importListInParts } from '#source/client/list-import-job';
import { caixaHeadings } from '#source/client/texts/content';
import { rowProblemLabel } from '#source/client/texts/group-labels';
import { ListProblem, RowProblem } from '#source/contract/list-import';

export function UploadForm(props: UploadFormProps): ReactNode {
  const { isRunning, outcome, progress, submit } = useListUpload(props);
  return (
    <Stack gap={Space.LARGE}>
      {outcome == null ? null : <ImportEndNotice outcome={outcome} />}
      <DialogForm.Root
        actions={
          <>
            <Button look={ButtonLook.SECONDARY} onClick={props.onCancel}>
              {outcome?.result == null ? copy.action.cancel : copy.action.close}
            </Button>
            <Button isBusy={isRunning} isSubmit>
              {copy.import.start}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        <FileField accept=".csv,text/csv" isRequired label={copy.import.file} name="file" />
        {isRunning ? (
          <ProgressBar
            label={copy.import.progress}
            maximum={progress.lineCount}
            value={progress.sentLineCount}
          />
        ) : null}
      </DialogForm.Root>
    </Stack>
  );
}

function useListUpload(props: UploadFormProps): ListUpload {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>({ lineCount: 1, sentLineCount: 0 });
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = event.currentTarget;
    const input = form instanceof HTMLFormElement ? form.querySelector('input') : null;
    const [file = null] = input?.files ?? [];
    if (file == null || isRunning) {
      return;
    }
    setIsRunning(true);
    setOutcome(null);
    const ended = await importListInParts({
      bytes: new Uint8Array(await file.arrayBuffer()),
      groupId: props.groupId,
      onProgress: (sentLineCount, lineCount) => {
        setProgress({ lineCount, sentLineCount });
      },
      origin: file.name,
      pause: async (milliseconds) => {
        await new Promise((resolve) => {
          setTimeout(resolve, milliseconds);
        });
      },
    });
    setOutcome(ended);
    setIsRunning(false);
    if (ended.result != null) {
      props.onDone();
    }
  };
  return { isRunning, outcome, progress, submit };
}

function ForeignListPanel(props: ForeignListPanelProps): ReactNode {
  return enumValue(Object.values(ListProblem), props.problem) == null ? null : (
    <Callout isAnnounced title={copy.import.foreignListTitle} tone={Tone.DANGER}>
      <Paragraph size={TextSize.BODY}>{copy.import.foreignListHelp}</Paragraph>
      <Paragraph size={TextSize.BODY}>{caixaHeadings.join(', ')}</Paragraph>
    </Callout>
  );
}

function ImportResult(props: ImportResultProps): ReactNode {
  const figures = (): ReadonlyArray<ResultFigure> => [
    { count: props.result.summary.created, label: copy.import.lotsCreated },
    { count: props.result.summary.changed, label: copy.import.lotsChanged },
    { count: props.result.summary.unchanged, label: copy.import.lotsUnchanged },
    { count: props.result.summary.delisted, label: copy.import.lotsDelisted },
    { count: props.result.summary.skipped, label: copy.import.lotsSkipped },
    { count: props.result.rejectedRows.length, label: copy.import.rejectedRows },
  ];
  return (
    <>
      <Panel look={PanelLook.PLAIN} title={copy.import.result}>
        <FigureList
          figures={figures().map((figure) => ({
            label: figure.label,
            value: String(figure.count),
          }))}
        />
      </Panel>
      {props.result.rejectedRows.length > 0 ? (
        <Panel look={PanelLook.PLAIN} title={copy.import.rejectedRows}>
          <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
            {copy.import.rejectedRowsHelp}
          </Paragraph>
          <List.Root gap={Space.LARGE}>
            {props.result.rejectedRows.map((row) => (
              <List.Item key={contentKey(row)}>
                {copy.import.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
              </List.Item>
            ))}
          </List.Root>
        </Panel>
      ) : null}
    </>
  );
}

function rowProblemText(problem: string): string {
  const known = enumValue(Object.values(RowProblem), problem);
  return known == null ? problem : rowProblemLabel(known);
}

function ImportEndNotice(props: ImportEndNoticeProps): ReactNode {
  const { outcome } = props;
  switch (outcome.end) {
    case ImportEnd.FINISHED:
      return outcome.result == null ? null : <ImportResult result={outcome.result} />;
    case ImportEnd.REFUSED:
      return <ForeignListPanel problem={outcome.problem ?? ''} />;
    case ImportEnd.STOPPED:
      return (
        <Callout isAnnounced title={copy.import.stoppedTitle} tone={Tone.WARNING}>
          {copy.import.stoppedHelp}
        </Callout>
      );
  }
}

type ForeignListPanelProps = { problem: string };

type ImportEndNoticeProps = { outcome: ImportOutcome };

type ImportProgress = { lineCount: number; sentLineCount: number };

type ImportResultProps = { result: ImportResultView };

type ListUpload = {
  isRunning: boolean;
  outcome: ImportOutcome | null;
  progress: ImportProgress;
  submit: (event: FormSubmit) => Promise<void>;
};

type ResultFigure = { count: number; label: string };

type UploadFormProps = { groupId: string; onCancel: () => void; onDone: () => void };
