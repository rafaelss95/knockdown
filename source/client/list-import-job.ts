import type { ImportPartView, ImportResultView } from '#source/contract/api.ts';
import {
  finishListImport,
  keepImportFile,
  sendListPart,
  settlePipeline,
} from '#source/client/api/groups.ts';
import { HEAD_LINE_COUNT, PART_LINE_COUNT } from '#source/contract/list-import.ts';

const MAXIMUM_FAILURE_COUNT = 4;
const MINIMUM_PART_LINE_COUNT = 1;
const PART_DIVISOR_AFTER_FAILURE = 2;
const RETRY_DELAY_IN_MILLISECONDS = 1000;

export enum ImportEnd {
  FINISHED = 'finished',
  REFUSED = 'refused',
  STOPPED = 'stopped',
}

export async function importListInParts(job: ListImportJob): Promise<ImportOutcome> {
  const lines = decodedText(job.bytes).split(/\r?\n/u);
  const head = lines.slice(0, HEAD_LINE_COUNT);
  const totals = emptyTotals();
  let start = 0;
  let lineCount = PART_LINE_COUNT;
  let failureCount = 0;
  job.onProgress(0, lines.length);
  while (start < lines.length) {
    const part = lines.slice(start, start + lineCount);
    const result = await sentPart(job, { firstLineNumber: start + 1, head, lines: part });
    if (result == null) {
      failureCount += 1;
      if (failureCount >= MAXIMUM_FAILURE_COUNT) {
        return { end: ImportEnd.STOPPED, problem: null, result: null };
      }
      await job.pause(RETRY_DELAY_IN_MILLISECONDS * failureCount);
      lineCount = Math.max(
        MINIMUM_PART_LINE_COUNT,
        Math.floor(lineCount / PART_DIVISOR_AFTER_FAILURE),
      );
      continue;
    }
    if (result.problem != null) {
      return { end: ImportEnd.REFUSED, problem: result.problem, result: null };
    }
    addPart(totals, result);
    failureCount = 0;
    start += part.length;
    job.onProgress(start, lines.length);
  }
  const result = await finishListImport(job.groupId, {
    ...totals,
    fileId: await keptFileId(job),
    origin: job.origin,
    states: [...new Set(totals.states)],
  });
  await settlePipeline(job.groupId);
  return { end: ImportEnd.FINISHED, problem: null, result };
}

async function sentPart(job: ListImportJob, part: SentPart): Promise<ImportPartView | null> {
  try {
    return await sendListPart(job.groupId, { ...part, origin: job.origin });
  } catch {
    return null;
  }
}

async function keptFileId(job: ListImportJob): Promise<string> {
  try {
    const compressed = await new Response(
      new Response(job.bytes).body?.pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    const kept = await keepImportFile(job.groupId, job.origin, new Uint8Array(compressed));
    return kept.fileId;
  } catch {
    return '';
  }
}

function decodedText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return Array.from(bytes, (byte) => String.fromCodePoint(byte)).join('');
  }
}

function emptyTotals(): ImportTotals {
  return {
    changed: 0,
    created: 0,
    listedIdentifiers: [],
    rejectedRows: [],
    skipped: 0,
    states: [],
    unchanged: 0,
  };
}

function addPart(totals: ImportTotals, result: ImportPartView): void {
  totals.changed += result.changed;
  totals.created += result.created;
  totals.skipped += result.skipped;
  totals.unchanged += result.unchanged;
  totals.listedIdentifiers.push(...result.listedIdentifiers);
  totals.rejectedRows.push(...result.rejectedRows);
  totals.states.push(...result.states);
}

export type ImportOutcome = {
  end: ImportEnd;
  problem: string | null;
  result: ImportResultView | null;
};

type ImportTotals = {
  changed: number;
  created: number;
  listedIdentifiers: string[];
  rejectedRows: ImportPartView['rejectedRows'][number][];
  skipped: number;
  states: string[];
  unchanged: number;
};

export type ListImportJob = {
  bytes: Uint8Array<ArrayBuffer>;
  groupId: string;
  onProgress: (sentLineCount: number, lineCount: number) => void;
  origin: string;
  pause: (milliseconds: number) => Promise<void>;
};

type SentPart = {
  firstLineNumber: number;
  head: readonly string[];
  lines: readonly string[];
};
