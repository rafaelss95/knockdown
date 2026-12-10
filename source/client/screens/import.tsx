import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { ImportOutcome } from "#source/client/list-import-job.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { Badge, BadgeTone } from "#source/client/components/badge.tsx";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import { Skeleton, SkeletonVariant } from "#source/client/components/skeleton.tsx";
import { showToast, ToastTone } from "#source/client/components/toast.tsx";
import { copy } from "#source/client/copy.ts";
import { currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { importListInParts, ImportEnd } from "#source/client/list-import-job.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { SelectGroupPanel } from "#source/client/parts/select-group.tsx";

const FILE_INPUT_ID = "import-file";
const VIEW_KEY = "import-view";

enum ImportLayout {
  CARDS = "cards",
  TABLE = "table",
}

const EXAMPLE_LAST = [
  { label: copy.importNew, value: "42" },
  { label: copy.importChanged, value: "3" },
  { label: copy.importUnchanged, value: "246" },
  { label: copy.importOut, value: "2" },
  { label: copy.importRejected, value: "1" },
] as const;

const EXAMPLE_RUNS = [
  {
    changed: "3",
    created: "42",
    note: "41 lotes entraram na triagem",
    out: "2",
    rejected: "1",
    status: "Concluída",
    when: "Hoje, 06:00",
  },
  {
    changed: "-",
    created: "-",
    note: "a CEF não respondeu (HTTP 403) · nada foi importado e a lista anterior continua valendo",
    out: "-",
    rejected: "-",
    status: "Recusada",
    when: "Ontem, 06:00",
  },
  {
    changed: "0",
    created: "0",
    note: "a lista não mudou",
    out: "0",
    rejected: "0",
    status: "Sem novidade",
    when: "11/03, 06:00",
  },
  {
    changed: "0",
    created: "8",
    note: "3 de 5 partes enviadas, retomada às 06:04",
    out: "0",
    rejected: "0",
    status: "Parcial",
    when: "10/03, 06:00",
  },
  {
    changed: "6",
    created: "17",
    note: "-",
    out: "1",
    rejected: "0",
    status: "Concluída",
    when: "09/03, 06:00",
  },
] as const;

export function ImportScreen(): JSX.Element {
  usePageTitle(() => copy.importations);
  const groupId = createMemo(() => currentGroupId() ?? storedGroupId());
  const [sentLineCount, setSentLineCount] = createSignal(0);
  const [lineCount, setLineCount] = createSignal(0);
  const [outcome, setOutcome] = createSignal<ImportOutcome | null>(null);
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [mode, setMode] = createSignal(storedView());
  const sending = (): boolean => outcome() == null && lineCount() > 0 && problems().length === 0;
  const state = (): string => {
    if (sending()) {
      return "loading";
    }
    if (problems().length > 0) {
      return "error";
    }
    return "ready";
  };
  const start = async (file: File): Promise<void> => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    setOutcome(null);
    setProblems([]);
    const result = await importListInParts({
      bytes,
      groupId: groupId() ?? "",
      onProgress: (sent, total) => {
        setSentLineCount(sent);
        setLineCount(total);
      },
      origin: file.name,
      pause: (milliseconds) =>
        new Promise((resolve) => {
          window.setTimeout(resolve, milliseconds);
        }),
    });
    setOutcome(result);
  };
  const sendFile = (file: File): void => {
    start(file).catch((error: unknown) => {
      setProblems(problemsOf(error));
      setLineCount(0);
      showToast(ToastTone.DANGER, copy.failedTitle);
    });
  };
  const choose = (next: string): void => {
    setMode(next);
    window.localStorage.setItem(VIEW_KEY, next);
  };
  return (
    <Show when={groupId() != null} fallback={<SelectGroupPanel />}>
      <article class="page imports" data-state={state()} data-view={mode()}>
        <header class="imports-header">
          <div>
            <h1 class="page-title">{copy.importations}</h1>
            <p class="muted">
              {copy.importSchedule} · <span class="example">{copy.importRunsCount}</span>
            </p>
          </div>
          <div class="imports-tools">
            <div class="view-switch">
              <Button onClick={() => choose(ImportLayout.TABLE)} tone={ButtonTone.SECONDARY}>
                {copy.bidsTable}
              </Button>
              <Button onClick={() => choose(ImportLayout.CARDS)} tone={ButtonTone.SECONDARY}>
                {copy.bidsCards}
              </Button>
            </div>
            <button
              class="button"
              onClick={() => document.querySelector<HTMLInputElement>(`#${FILE_INPUT_ID}`)?.focus()}
              type="button"
            >
              {copy.importManual}
            </button>
            <Badge tone={BadgeTone.GOLD}>{copy.importException}</Badge>
          </div>
        </header>
        <Show when={sending()}>
          <div aria-busy="true">
            <Skeleton variant={SkeletonVariant.PAGE} />
            <p class="muted">
              {copy.importProgress} {sentLineCount()} / {lineCount()}
            </p>
          </div>
        </Show>
        <ProblemList problems={problems()} />
        <Show when={outcome()}>{(result) => <ImportResult outcome={result()} />}</Show>
        <section class="card example" data-surface="true">
          <h2 class="imports-kicker">{copy.importDailyTitle}</h2>
          <p>{copy.importDailyActive}</p>
          <p class="empty">{copy.importWaitingFirst}</p>
          <p>
            {copy.importMailSummary} · {copy.importMailOff}
          </p>
          <p class="muted">{copy.importAfterFirst}</p>
        </section>
        <ManualImport onFile={sendFile} />
        <section class="card example">
          <div class="imports-last-head">
            <h2 class="imports-kicker">{copy.importLast}</h2>
            <Badge tone={BadgeTone.GREEN}>{copy.importLastDone}</Badge>
          </div>
          <p>{copy.importLastWhen}</p>
          <p class="muted">{copy.importLastMeta}</p>
          <ul class="imports-figures">
            <For each={EXAMPLE_LAST}>
              {(item) => (
                <li>
                  <span class="number">{item.value}</span>
                  <span class="muted">{item.label}</span>
                </li>
              )}
            </For>
          </ul>
          <p class="imports-wide muted">{copy.importLastSource}</p>
          <p class="imports-wide muted">{copy.importLastRead}</p>
        </section>
        <section>
          <h2 class="imports-kicker">{copy.importRuns}</h2>
          <ul class="imports-list example">
            <For each={EXAMPLE_RUNS}>{(run) => <RunCard note={run.note} run={run} />}</For>
          </ul>
          <div class="imports-table card example" data-surface="true">
            <div class="imports-row imports-head">
              <span>{copy.importHeadWhen}</span>
              <span>{copy.importHeadNew}</span>
              <span>{copy.importHeadChanged}</span>
              <span>{copy.importHeadOut}</span>
              <span>{copy.importHeadRejected}</span>
              <span>{copy.importHeadStatus}</span>
              <span>{copy.importHeadNote}</span>
            </div>
            <For each={EXAMPLE_RUNS}>
              {(run) => (
                <div class="imports-row">
                  <span>{run.when}</span>
                  <span>{run.created}</span>
                  <span>{run.changed}</span>
                  <span>{run.out}</span>
                  <span>{run.rejected}</span>
                  <span>{run.status}</span>
                  <span>{run.note}</span>
                </div>
              )}
            </For>
          </div>
          <ul class="imports-cards example">
            <For each={EXAMPLE_RUNS}>{(run) => <RunCard note={run.note} run={run} />}</For>
          </ul>
        </section>
        <section class="card example">
          <h2 class="imports-kicker">{copy.importRejectedTitle}</h2>
          <p>{copy.importRejectedLine}</p>
          <p class="muted">{copy.importRejectedDetail}</p>
        </section>
        <p class="muted">{copy.importTransaction}</p>
      </article>
    </Show>
  );
}

function ManualImport(props: ManualImportProps): JSX.Element {
  const [linkGap, setLinkGap] = createSignal(false);
  return (
    <section class="card imports-manual">
      <h2 class="imports-kicker">{copy.importManualTitle}</h2>
      <label class="imports-action">
        <input
          accept=".csv,text/csv"
          class="imports-file"
          id={FILE_INPUT_ID}
          name="import-file"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file != null) {
              props.onFile(file);
            }
          }}
          type="file"
        />
        <span>{copy.importSendFile}</span>
        <span class="muted">{copy.importSendFileHelp}</span>
      </label>
      <button class="imports-action example" onClick={() => setLinkGap(true)} type="button">
        <span>{copy.importPasteLink}</span>
        <span class="muted">{copy.importPasteLinkHelp}</span>
      </button>
      <Show when={linkGap()}>
        <p class="notice" role="status">
          {copy.importLinkGap}
        </p>
      </Show>
      <p class="imports-action">
        <span>{copy.importFormat}</span>
        <span class="muted">{copy.importFormatHelp}</span>
      </p>
      <p class="muted imports-wide">{copy.importManualNote}</p>
    </section>
  );
}

function RunCard(props: RunCardProps): JSX.Element {
  const run = props.run;
  return (
    <li class="card">
      <p>{run.when}</p>
      <p>
        {copy.importHeadNew} {run.created} · {copy.importHeadChanged} {run.changed} ·{" "}
        {copy.importHeadOut} {run.out} · {copy.importHeadRejected} {run.rejected}
      </p>
      <p>{run.status}</p>
      <p class="muted">{props.note}</p>
    </li>
  );
}

function ImportResult(props: ImportResultProps): JSX.Element {
  const outcome = props.outcome;
  if (outcome.end === ImportEnd.STOPPED) {
    return (
      <section class="panel" role="alert">
        <h2>{copy.importStoppedTitle}</h2>
        <p class="muted">{copy.importStoppedHelp}</p>
      </section>
    );
  }
  if (outcome.end === ImportEnd.REFUSED) {
    return (
      <section class="panel" role="alert">
        <h2>{copy.foreignListTitle}</h2>
        <p class="muted">{copy.foreignListHelp}</p>
      </section>
    );
  }
  const summary = outcome.result?.summary ?? null;
  return (
    <section class="card">
      <h2>{copy.importResult}</h2>
      <p>
        {copy.lotsCreated}: {summary?.created ?? 0}
      </p>
      <p>
        {copy.lotsChanged}: {summary?.changed ?? 0}
      </p>
      <p>
        {copy.lotsUnchanged}: {summary?.unchanged ?? 0}
      </p>
      <p>
        {copy.lotsDelisted}: {summary?.delisted ?? 0}
      </p>
      <p>
        {copy.lotsSkipped}: {summary?.skipped ?? 0}
      </p>
    </section>
  );
}

function storedView(): string {
  return window.localStorage.getItem(VIEW_KEY) ?? ImportLayout.TABLE;
}

type ExampleRun = (typeof EXAMPLE_RUNS)[number];

type ImportResultProps = {
  outcome: ImportOutcome;
};

type ManualImportProps = {
  onFile: (file: File) => void;
};

type RunCardProps = {
  note: string;
  run: ExampleRun;
};
