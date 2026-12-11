import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { ImportOutcome } from '#source/client/list-import-job.ts';
import type { ImportResultView } from '#source/contract/api.ts';
import { caixaHeadings, copy, rowProblemLabel } from '#source/client/copy.ts';
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { Callout, CalloutTone } from '#source/client/design-system/callout.tsx';
import { DialogForm } from '#source/client/design-system/dialog.tsx';
import { FileField } from '#source/client/design-system/fields/file-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { ProgressBar } from '#source/client/design-system/progress-bar.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { contentKey } from '#source/client/keys.ts';
import { ImportEnd, importListInParts } from '#source/client/list-import-job.ts';
import { ListProblem, RowProblem } from '#source/contract/list-import.ts';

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
      {outcome?.end === ImportEnd.REFUSED ? (
        <ForeignListPanel problem={outcome?.problem ?? ''} />
      ) : null}
      {outcome?.result == null ? null : <ImportResult result={outcome.result} />}
      {outcome?.end === ImportEnd.STOPPED ? (
        <Callout isAlert title={copy.importStoppedTitle} tone={CalloutTone.WARNING}>
          {copy.importStoppedHelp}
        </Callout>
      ) : null}
      <DialogForm
        actions={
          <>
            <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
              {outcome?.result == null ? copy.cancel : copy.close}
            </Button>
            <Button isBusy={isRunning} isSubmit>
              {copy.import}
            </Button>
          </>
        }
        onSubmit={(event) => void submit(event)}
      >
        <FileField accept=".csv,text/csv" isRequired label={copy.importFile} name="file" />
        {isRunning ? (
          <ProgressBar
            label={copy.importProgress}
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
    <Callout isAlert title={copy.foreignListTitle} tone={CalloutTone.DANGER}>
      <Paragraph size={TextSize.BODY}>{copy.foreignListHelp}</Paragraph>
      <Paragraph size={TextSize.BODY}>{caixaHeadings.join(', ')}</Paragraph>
    </Callout>
  ) : null;
}

function ImportResult(props: ImportResultProps): ReactNode {
  const figures = (): readonly ResultFigure[] => [
    { count: props.result.summary.created, label: copy.lotsCreated },
    { count: props.result.summary.changed, label: copy.lotsChanged },
    { count: props.result.summary.unchanged, label: copy.lotsUnchanged },
    { count: props.result.summary.delisted, label: copy.lotsDelisted },
    { count: props.result.summary.skipped, label: copy.lotsSkipped },
    { count: props.result.rejectedRows.length, label: copy.rejectedRows },
  ];
  return (
    <>
      <Panel look={PanelStyle.PLAIN} title={copy.importResult}>
        <FigureList
          figures={figures().map((figure) => ({
            label: figure.label,
            value: String(figure.count),
          }))}
        />
      </Panel>
      {props.result.rejectedRows.length > 0 ? (
        <Panel look={PanelStyle.PLAIN} title={copy.rejectedRows}>
          <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
            {copy.rejectedRowsHelp}
          </Paragraph>
          <List gap={Space.LARGE}>
            {props.result.rejectedRows.map((row) => (
              <ListItem key={contentKey(row)}>
                {copy.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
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

type ForeignListPanelProps = {
  problem: string;
};

type ImportProgress = {
  lineCount: number;
  sentLineCount: number;
};

type ImportResultProps = {
  result: ImportResultView;
};

type ResultFigure = {
  count: number;
  label: string;
};

type UploadFormProps = {
  groupId: string;
  onCancel: () => void;
  onDone: () => void;
};
