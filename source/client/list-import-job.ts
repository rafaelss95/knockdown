import type { ImportPartView, ImportResultView } from '#source/contract/api';
import {
  finishListImport,
  keepImportFile,
  sendListPart,
  settleFunnel,
} from '#source/client/api/groups';
import { decodeListFile, HEAD_LINE_COUNT, PART_LINE_COUNT } from '#source/contract/list-import';

const LINE_BREAK_PATTERN = /\r?\n/u;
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
  const lines = decodeListFile(job.bytes).split(LINE_BREAK_PATTERN);
  const headLines = lines.slice(0, HEAD_LINE_COUNT);
  const parts: ImportPartView[] = [];
  let start = 0;
  let lineCount = PART_LINE_COUNT;
  let failureCount = 0;
  job.onProgress(0, lines.length);
  while (start < lines.length) {
    const partLines = lines.slice(start, start + lineCount);
    const result = await sentPart(job, { firstLineNumber: start + 1, headLines, lines: partLines });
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
    parts.push(result);
    failureCount = 0;
    start += partLines.length;
    job.onProgress(start, lines.length);
  }
  const totals = totalsOf(parts);
  const result = await finishListImport(job.groupId, {
    ...totals,
    fileId: (await keptFileId(job)) ?? '',
    origin: job.origin,
    states: [...new Set(totals.states)],
  });
  await settleFunnel(job.groupId);
  return { end: ImportEnd.FINISHED, problem: null, result };
}

async function sentPart(job: ListImportJob, part: SentPart): Promise<ImportPartView | null> {
  try {
    return await sendListPart(job.groupId, { ...part, origin: job.origin });
  } catch {
    return null;
  }
}

async function keptFileId(job: ListImportJob): Promise<string | null> {
  try {
    const compressed = await new Response(
      new Response(job.bytes).body?.pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    const kept = await keepImportFile(job.groupId, job.origin, new Uint8Array(compressed));
    return kept.fileId;
  } catch {
    return null;
  }
}

function totalsOf(parts: ReadonlyArray<ImportPartView>): ImportTotals {
  const countOf = (pick: (part: ImportPartView) => number): number => {
    let count = 0;
    for (const part of parts) {
      count += pick(part);
    }
    return count;
  };
  return {
    changed: countOf((part) => part.changed),
    created: countOf((part) => part.created),
    listedIdentifiers: parts.flatMap((part) => part.listedIdentifiers),
    rejectedRows: parts.flatMap((part) => part.rejectedRows),
    skipped: countOf((part) => part.skipped),
    states: parts.flatMap((part) => part.states),
    unchanged: countOf((part) => part.unchanged),
  };
}

export type ImportOutcome = {
  end: ImportEnd;
  problem: string | null;
  result: ImportResultView | null;
};

type ImportTotals = {
  changed: number;
  created: number;
  listedIdentifiers: ReadonlyArray<string>;
  rejectedRows: ImportPartView['rejectedRows'];
  skipped: number;
  states: ReadonlyArray<string>;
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
  headLines: ReadonlyArray<string>;
  lines: ReadonlyArray<string>;
};
