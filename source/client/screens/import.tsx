import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { ImportOutcome } from '#source/client/list-import-job.ts';
import type { ImportResultView } from '#source/contract/api.ts';
import { caixaHeadings, copy, rowProblemLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { contentKey } from '#source/client/keys.ts';
import { ImportEnd, importListInParts } from '#source/client/list-import-job.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Button } from '#source/client/parts/button.tsx';
import { FileField } from '#source/client/parts/fields.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ListProblem, RowProblem } from '#source/contract/list-import.ts';

export function ImportScreen(): ReactNode {
  const params = useParams();
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>({ lineCount: 1, sentLineCount: 0 });
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  usePageTitle(copy.import);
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
      groupId: params['groupId'] ?? '',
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
  };
  return (
    <>
      <PageHeader subtitle={copy.importHelp} title={copy.import} />
      <div className="stack">
        {outcome?.end === ImportEnd.REFUSED ? (
          <ForeignListPanel problem={outcome?.problem ?? ''} />
        ) : null}
        {outcome?.result == null ? null : <ImportResult result={outcome.result} />}
        {outcome?.end === ImportEnd.STOPPED ? (
          <section aria-labelledby="stopped-title" className="panel" role="alert">
            <h2 id="stopped-title">{copy.importStoppedTitle}</h2>
            <p>{copy.importStoppedHelp}</p>
          </section>
        ) : null}
        <form className="panel form-page" onSubmit={submit}>
          <FileField accept=".csv,text/csv" isRequired label={copy.importFile} name="file" />
          <div className="dialog-actions">
            <Button isBusy={isRunning} isSubmit>
              {copy.import}
            </Button>
          </div>
          {isRunning ? (
            <div className="field-group">
              <label className="field-label" htmlFor="import-progress">
                {copy.importProgress}
              </label>
              <progress
                className="progress"
                id="import-progress"
                max={progress.lineCount}
                value={progress.sentLineCount}
              />
            </div>
          ) : null}
        </form>
      </div>
    </>
  );
}

function ForeignListPanel(props: ForeignListPanelProps): ReactNode {
  return enumValue(Object.values(ListProblem), props.problem) ? (
    <section aria-labelledby="foreign-title" className="panel" role="alert">
      <h2 id="foreign-title">{copy.foreignListTitle}</h2>
      <p>{copy.foreignListHelp}</p>
      <p>{caixaHeadings.join(', ')}</p>
    </section>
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
      <section aria-labelledby="result-title" className="panel">
        <h2 id="result-title">{copy.importResult}</h2>
        <dl className="figures">
          {figures().map((figure) => (
            <div key={contentKey(figure)} className="figure-item">
              <dt>{figure.label}</dt>
              <dd>{figure.count}</dd>
            </div>
          ))}
        </dl>
      </section>
      {props.result.rejectedRows.length > 0 ? (
        <section aria-labelledby="rejected-title" className="panel">
          <h2 id="rejected-title">{copy.rejectedRows}</h2>
          <p className="muted">{copy.rejectedRowsHelp}</p>
          <ul className="stack">
            {props.result.rejectedRows.map((row) => (
              <li key={contentKey(row)}>
                {copy.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
              </li>
            ))}
          </ul>
        </section>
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
