import { PipelineColumn } from '#source/domain/pipeline';

const LAST_COLUMN_KEY = 'classify:last-column';

export function storedLastColumn(): PipelineColumn | null {
  try {
    const stored = window.localStorage.getItem(LAST_COLUMN_KEY);
    return Object.values(PipelineColumn).find((column) => column === stored) ?? null;
  } catch {
    return null;
  }
}

export function saveLastColumn(column: PipelineColumn): boolean {
  try {
    window.localStorage.setItem(LAST_COLUMN_KEY, column);
    return true;
  } catch {
    return false;
  }
}
