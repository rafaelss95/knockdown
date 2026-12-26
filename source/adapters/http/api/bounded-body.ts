import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { ValidationError } from '#source/application/validation-error';
import { BODY_PROBLEM } from '#source/contract/request-fields';

export async function boundedBytes(
  request: Request,
  maximumByteCount: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const announcedByteCount = numberOrNull(request.headers.get('Content-Length')) ?? 0;
  if (announcedByteCount > maximumByteCount) {
    throw new ValidationError([BODY_PROBLEM]);
  }
  const reader = request.body?.getReader();
  if (reader == null) {
    return new Uint8Array();
  }
  const chunks: Uint8Array[] = [];
  let byteCount = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    byteCount += value.byteLength;
    if (byteCount > maximumByteCount) {
      await reader.cancel();
      throw new ValidationError([BODY_PROBLEM]);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(byteCount);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function boundedText(request: Request, maximumByteCount: number): Promise<string> {
  return new TextDecoder().decode(await boundedBytes(request, maximumByteCount));
}
