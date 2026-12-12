import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { ImportOutcome } from '#source/client/list-import-job';
import type { ImportResultView } from '#source/contract/api';
import { caixaHeadings, copy, rowProblemLabel } from '#source/client/copy';
import { Button, ButtonTone } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { DialogForm } from '#source/client/design-system/dialog';
import { FigureList } from '#source/client/design-system/figure-list';
import { FileField } from '#source/client/design-system/file-field';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ProgressBar } from '#source/client/design-system/progress-bar';
import { Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { contentKey } from '#source/client/keys';
import { ImportEnd, importListInParts } from '#source/client/list-import-job';
import { ListProblem, RowProblem } from '#source/contract/list-import';

export function UploadForm(props: UploadFormProps): ReactNode {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>({ lineCount: 1, sentLineCount: 0 });
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const submit = async (event: FormSubmit): Promise<void> => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form instanceof HTMLFormElement ? form.querySelector('input') : null;
    const file = input?.files?.[0] ?? null;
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
  return (
    <Stack gap={Space.LARGE}>
      {outcome == null ? null : <ImportEndNotice outcome={outcome} />}
      <DialogForm
        actions={
          <>
            <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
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
      </DialogForm>
    </Stack>
  );
}

function ForeignListPanel(props: ForeignListPanelProps): ReactNode {
  return enumValue(Object.values(ListProblem), props.problem) ? (
    <Callout isAnnounced title={copy.import.foreignListTitle} tone={Tone.DANGER}>
      <Paragraph size={TextSize.BODY}>{copy.import.foreignListHelp}</Paragraph>
      <Paragraph size={TextSize.BODY}>{caixaHeadings.join(', ')}</Paragraph>
    </Callout>
  ) : null;
}

function ImportResult(props: ImportResultProps): ReactNode {
  const figures = (): readonly ResultFigure[] => [
    { count: props.result.summary.created, label: copy.import.lotsCreated },
    { count: props.result.summary.changed, label: copy.import.lotsChanged },
    { count: props.result.summary.unchanged, label: copy.import.lotsUnchanged },
    { count: props.result.summary.delisted, label: copy.import.lotsDelisted },
    { count: props.result.summary.skipped, label: copy.import.lotsSkipped },
    { count: props.result.rejectedRows.length, label: copy.import.rejectedRows },
  ];
  return (
    <>
      <Panel look={PanelStyle.PLAIN} title={copy.import.result}>
        <FigureList
          figures={figures().map((figure) => ({
            label: figure.label,
            value: String(figure.count),
          }))}
        />
      </Panel>
      {props.result.rejectedRows.length > 0 ? (
        <Panel look={PanelStyle.PLAIN} title={copy.import.rejectedRows}>
          <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
            {copy.import.rejectedRowsHelp}
          </Paragraph>
          <List gap={Space.LARGE}>
            {props.result.rejectedRows.map((row) => (
              <ListItem key={contentKey(row)}>
                {copy.import.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
              </ListItem>
            ))}
          </List>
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

type ForeignListPanelProps = { readonly problem: string };

type ImportEndNoticeProps = { readonly outcome: ImportOutcome };

type ImportProgress = { readonly lineCount: number; readonly sentLineCount: number };

type ImportResultProps = { readonly result: ImportResultView };

type ResultFigure = { readonly count: number; readonly label: string };

type UploadFormProps = {
  readonly groupId: string;
  readonly onCancel: () => void;
  readonly onDone: () => void;
};
