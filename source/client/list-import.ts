const MAXIMUM_FAILURE_COUNT = 4;
const MINIMUM_PART_LINE_COUNT = 1;
const PART_DIVISOR_AFTER_FAILURE = 2;
const RETRY_DELAY_IN_MILLISECONDS = 1000;

function startListImport(form: HTMLFormElement): void {
  const page = importPageOf(form);
  if (page == null) {
    return;
  }
  form.addEventListener("submit", (event) => {
    const file = page.input.files?.item(0) ?? null;
    if (file == null) {
      return;
    }
    event.preventDefault();
    if (form.getAttribute("data-running") === "true") {
      return;
    }
    form.setAttribute("data-running", "true");
    void sendList(page, file).catch(() => {
      showStopped(page);
    });
  });
}

function importPageOf(form: HTMLFormElement): ImportPage | null {
  const input = form.querySelector<HTMLInputElement>('input[type="file"]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const progress = form.querySelector<HTMLElement>('[data-part="import-progress"]');
  const bar = form.querySelector("progress");
  const finish = document.querySelector<HTMLFormElement>('[data-part="import-finish"]');
  const stopped = document.querySelector<HTMLElement>('[data-part="import-stopped"]');
  const partsPath = form.getAttribute("data-parts-path");
  const headLineCount = Number(form.getAttribute("data-head-line-count"));
  const partLineCount = Number(form.getAttribute("data-part-line-count"));
  const hasCounts =
    Number.isSafeInteger(headLineCount) &&
    headLineCount > 0 &&
    Number.isSafeInteger(partLineCount) &&
    partLineCount > 0;
  if (
    input == null ||
    button == null ||
    progress == null ||
    bar == null ||
    finish == null ||
    stopped == null ||
    partsPath == null ||
    !hasCounts
  ) {
    return null;
  }
  return {
    bar,
    button,
    finish,
    form,
    headLineCount,
    input,
    partLineCount,
    partsPath,
    progress,
    stopped,
  };
}

async function sendList(page: ImportPage, file: File): Promise<void> {
  page.button.setAttribute("aria-disabled", "true");
  page.progress.hidden = false;
  page.stopped.hidden = true;
  showProblem(null);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const lines = decodedText(bytes).split(/\r?\n/u);
  page.bar.max = lines.length;
  page.bar.value = 0;
  await sendParts(
    {
      head: lines.slice(0, page.headLineCount),
      lines,
      origin: file.name,
      page,
      totals: {
        changed: 0,
        created: 0,
        listed: [],
        rejected: [],
        skipped: 0,
        states: new Set(),
        unchanged: 0,
      },
    },
    0,
    page.partLineCount,
    0,
  );
}

function decodedText(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
  }
}

async function sendParts(
  job: ImportJob,
  start: number,
  lineCount: number,
  failureCount: number,
): Promise<void> {
  if (start >= job.lines.length) {
    submitFinish(job);
    return;
  }
  const lines = job.lines.slice(start, start + lineCount);
  const result = await sendPart(job, start, lines);
  if (result == null) {
    if (failureCount + 1 >= MAXIMUM_FAILURE_COUNT) {
      showStopped(job.page);
      return;
    }
    await pause(RETRY_DELAY_IN_MILLISECONDS * (failureCount + 1));
    const smallerCount = Math.floor(lineCount / PART_DIVISOR_AFTER_FAILURE);
    await sendParts(job, start, Math.max(MINIMUM_PART_LINE_COUNT, smallerCount), failureCount + 1);
    return;
  }
  if (result.problem != null) {
    showProblem(result.problem);
    finishRun(job.page);
    return;
  }
  addPart(job.totals, result);
  job.page.bar.value = start + lines.length;
  await sendParts(job, start + lines.length, lineCount, 0);
}

async function sendPart(
  job: ImportJob,
  start: number,
  lines: readonly string[],
): Promise<PartResult | null> {
  try {
    const response = await fetch(job.page.partsPath, {
      body: JSON.stringify({
        firstLineNumber: start + 1,
        head: job.head,
        lines,
        origin: job.origin,
      }),
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      method: "POST",
      redirect: "error",
    });
    if (!response.ok) {
      return null;
    }
    const body: unknown = await response.json();
    return partResultFrom(body);
  } catch {
    return null;
  }
}

function partResultFrom(body: unknown): PartResult | null {
  if (typeof body !== "object" || body == null) {
    return null;
  }
  const values = new Map(Object.entries(body));
  const changed = countOf(values.get("changed"));
  const created = countOf(values.get("created"));
  const skipped = countOf(values.get("skipped"));
  const unchanged = countOf(values.get("unchanged"));
  const listedIdentifiers = textsOf(values.get("listedIdentifiers"));
  const states = textsOf(values.get("states"));
  const rejectedRows = rejectedTokensOf(values.get("rejectedRows"));
  const problem = values.get("problem");
  if (
    changed == null ||
    created == null ||
    skipped == null ||
    unchanged == null ||
    listedIdentifiers == null ||
    states == null ||
    rejectedRows == null
  ) {
    return null;
  }
  return {
    changed,
    created,
    listedIdentifiers,
    problem: typeof problem === "string" ? problem : null,
    rejectedRows,
    skipped,
    states,
    unchanged,
  };
}

function countOf(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function textsOf(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const texts: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      return null;
    }
    texts.push(item);
  }
  return texts;
}

function rejectedTokensOf(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const tokens: string[] = [];
  for (const item of value) {
    const row = typeof item === "object" && item != null ? new Map(Object.entries(item)) : null;
    const lineNumber = row?.get("lineNumber");
    const problem = row?.get("problem");
    if (typeof lineNumber !== "number" || typeof problem !== "string") {
      return null;
    }
    tokens.push(`${String(lineNumber)}:${problem}`);
  }
  return tokens;
}

function addPart(totals: ImportTotals, result: PartResult): void {
  totals.changed += result.changed;
  totals.created += result.created;
  totals.skipped += result.skipped;
  totals.unchanged += result.unchanged;
  totals.listed.push(...result.listedIdentifiers);
  totals.rejected.push(...result.rejectedRows);
  for (const state of result.states) {
    totals.states.add(state);
  }
}

function submitFinish(job: ImportJob): void {
  const { totals } = job;
  const values = new Map([
    ["changed", String(totals.changed)],
    ["created", String(totals.created)],
    ["listed", totals.listed.join(" ")],
    ["origin", job.origin],
    ["rejected", totals.rejected.join(" ")],
    ["skipped", String(totals.skipped)],
    ["states", [...totals.states].join(" ")],
    ["unchanged", String(totals.unchanged)],
  ]);
  for (const field of job.page.finish.querySelectorAll<HTMLInputElement>("input[name]")) {
    field.value = values.get(field.name) ?? "";
  }
  job.page.finish.submit();
}

function showProblem(problem: string | null): void {
  for (const panel of document.querySelectorAll<HTMLElement>('[data-part="import-problem"]')) {
    panel.hidden = panel.getAttribute("data-problem") !== problem;
  }
}

function showStopped(page: ImportPage): void {
  page.stopped.hidden = false;
  finishRun(page);
}

function finishRun(page: ImportPage): void {
  page.progress.hidden = true;
  page.button.removeAttribute("aria-disabled");
  page.form.removeAttribute("data-running");
}

async function pause(milliseconds: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export function startListImports(): void {
  for (const form of document.querySelectorAll<HTMLFormElement>('[data-part="list-import"]')) {
    startListImport(form);
  }
}

startListImports();

type ImportJob = {
  head: readonly string[];
  lines: readonly string[];
  origin: string;
  page: ImportPage;
  totals: ImportTotals;
};

type ImportPage = {
  bar: HTMLProgressElement;
  button: HTMLButtonElement;
  finish: HTMLFormElement;
  form: HTMLFormElement;
  headLineCount: number;
  input: HTMLInputElement;
  partLineCount: number;
  partsPath: string;
  progress: HTMLElement;
  stopped: HTMLElement;
};

type ImportTotals = {
  changed: number;
  created: number;
  listed: string[];
  rejected: string[];
  skipped: number;
  states: Set<string>;
  unchanged: number;
};

type PartResult = {
  changed: number;
  created: number;
  listedIdentifiers: readonly string[];
  problem: string | null;
  rejectedRows: readonly string[];
  skipped: number;
  states: readonly string[];
  unchanged: number;
};
