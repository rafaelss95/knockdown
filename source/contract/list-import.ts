export enum ListProblem {
  MISSING_HEADER = 'missing-header',
}

export enum RowProblem {
  INVALID_STATE = 'invalid-state',
  MISSING_IDENTIFIER = 'missing-identifier',
}

export const HEAD_LINE_COUNT = 20;
export const PART_LINE_COUNT = 100;

export function decodeListFile(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return Array.from(bytes, (byte) => String.fromCodePoint(byte)).join('');
  }
}
