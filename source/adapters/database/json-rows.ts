const MAXIMUM_CHUNK_BYTES = 1_000_000;
const encoder = new TextEncoder();

export function jsonChunks(
  rows: ReadonlyArray<unknown>,
  maximumBytes: number = MAXIMUM_CHUNK_BYTES,
): ReadonlyArray<string> {
  const chunks: string[] = [];
  let texts: string[] = [];
  let byteCount = 0;
  for (const row of rows) {
    const text = JSON.stringify(row);
    const rowByteCount = encoder.encode(text).length + 1;
    if (texts.length > 0 && byteCount + rowByteCount > maximumBytes) {
      chunks.push(`[${texts.join(',')}]`);
      texts = [];
      byteCount = 0;
    }
    texts.push(text);
    byteCount += rowByteCount;
  }
  if (texts.length > 0) {
    chunks.push(`[${texts.join(',')}]`);
  }
  return chunks;
}

export function jsonFields(names: ReadonlyArray<string>): string {
  return names.map((name) => `json_extract(value, '$.${name}')`).join(', ');
}
