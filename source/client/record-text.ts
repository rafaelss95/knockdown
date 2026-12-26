import type { RecordFlag } from '#source/domain/record-reading';
import { attachmentPatterns, recordFlagPatterns } from '#source/client/texts/record-texts';

const ACCENT_MARK_PATTERN = /\p{M}/gu;

export function readRecordText(text: string): RecordTextReading {
  const normalized = text.normalize('NFD').replaceAll(ACCENT_MARK_PATTERN, '').toLowerCase();
  const flags: RecordFlag[] = [];
  for (const { flag, pattern } of recordFlagPatterns()) {
    if (!pattern.test(normalized)) {
      continue;
    }
    flags.push(flag);
  }
  const { canceled, mentioned } = attachmentPatterns();
  const canceledCount = normalized.match(canceled)?.length ?? 0;
  const mentionCount = normalized.replaceAll(canceled, ' ').match(mentioned)?.length ?? 0;
  return { attachmentCount: Math.max(0, mentionCount - canceledCount), flags };
}

export type RecordTextReading = { attachmentCount: number; flags: ReadonlyArray<RecordFlag> };
