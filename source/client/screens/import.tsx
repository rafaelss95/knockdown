import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createSignal, For, Show } from 'solid-js';
import type { ImportOutcome } from '#source/client/list-import-job.ts';
import type { ImportResultView } from '#source/contract/api.ts';
import { caixaHeadings, copy, rowProblemLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { ImportEnd, importListInParts } from '#source/client/list-import-job.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ListProblem, RowProblem } from '#source/contract/list-import.ts';

export function ImportScreen(): JSX.Element {
  const params = useParams();
  const [isRunning, setRunning] = createSignal(false);
  const [progress, setProgress] = createSignal<ImportProgress>({ lineCount: 1, sentLineCount: 0 });
  const [outcome, setOutcome] = createSignal<ImportOutcome | null>(null);
  usePageTitle(() => copy.import);
  const submit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form instanceof HTMLFormElement ? form.querySelector('input') : null;
    const file = input?.files?.[0] ?? null;
    if (file == null || isRunning()) {
      return;
    }
    setRunning(true);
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
    setRunning(false);
  };
  return (
    <>
      <h1>{copy.import}</h1>
      <p class="muted">{copy.importHelp}</p>
      <div class="stack">
        <Show when={outcome()?.end === ImportEnd.REFUSED}>
          <ForeignListPanel problem={outcome()?.problem ?? ''} />
        </Show>
        <Show when={outcome()?.result}>{(result) => <ImportResult result={result()} />}</Show>
        <Show when={outcome()?.end === ImportEnd.STOPPED}>
          <section aria-labelledby="stopped-title" class="panel" role="alert">
            <h2 id="stopped-title">{copy.importStoppedTitle}</h2>
            <p>{copy.importStoppedHelp}</p>
          </section>
        </Show>
        <form class="panel form" onSubmit={submit}>
          <label for="import-file">{copy.importFile}</label>
          <input accept=".csv,text/csv" id="import-file" name="file" required type="file" />
          <button aria-disabled={isRunning() ? 'true' : 'false'} class="button" type="submit">
            {copy.import}
          </button>
          <Show when={isRunning()}>
            <div class="stack">
              <label for="import-progress">{copy.importProgress}</label>
              <progress
                class="progress"
                id="import-progress"
                max={progress().lineCount}
                value={progress().sentLineCount}
              />
            </div>
          </Show>
        </form>
      </div>
    </>
  );
}

function ForeignListPanel(props: ForeignListPanelProps): JSX.Element {
  return (
    <Show when={enumValue(Object.values(ListProblem), props.problem)}>
      <section aria-labelledby="foreign-title" class="panel" role="alert">
        <h2 id="foreign-title">{copy.foreignListTitle}</h2>
        <p>{copy.foreignListHelp}</p>
        <p>{caixaHeadings.join(', ')}</p>
      </section>
    </Show>
  );
}

function ImportResult(props: ImportResultProps): JSX.Element {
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
      <section aria-labelledby="result-title" class="panel">
        <h2 id="result-title">{copy.importResult}</h2>
        <dl class="figures">
          <For each={figures()}>
            {(figure) => (
              <div class="figure-item">
                <dt>{figure.label}</dt>
                <dd>{figure.count}</dd>
              </div>
            )}
          </For>
        </dl>
      </section>
      <Show when={props.result.rejectedRows.length > 0}>
        <section aria-labelledby="rejected-title" class="panel">
          <h2 id="rejected-title">{copy.rejectedRows}</h2>
          <p class="muted">{copy.rejectedRowsHelp}</p>
          <ul class="stack">
            <For each={props.result.rejectedRows}>
              {(row) => (
                <li>
                  {copy.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
                </li>
              )}
            </For>
          </ul>
        </section>
      </Show>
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
