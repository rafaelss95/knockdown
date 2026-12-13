import type { ListCheck, ListProbe } from '#source/application/ports';
import { caixaListUrl } from '#source/adapters/caixa/caixa-format';
import { hasCaixaHeader } from '#source/adapters/caixa/caixa-list';
import { decodeListFile } from '#source/contract/list-import';

const HEAD_BYTE_COUNT = 4096;
const PROBE_TIMEOUT_IN_MILLISECONDS = 10_000;
const UNANSWERED_STATUS = 0;

export function caixaListProbe(fetcher: typeof fetch): ListProbe {
  return {
    check: async (state) => {
      try {
        const response = await fetcher(caixaListUrl(state), {
          headers: { 'User-Agent': 'Knockdown' },
          signal: AbortSignal.timeout(PROBE_TIMEOUT_IN_MILLISECONDS),
        });
        if (!response.ok || response.body == null) {
          return { httpStatus: response.status, isAvailable: false };
        }
        const head = decodeListFile(await headOf(response.body));
        return { httpStatus: response.status, isAvailable: hasCaixaHeader(head) };
      } catch {
        return { httpStatus: UNANSWERED_STATUS, isAvailable: false };
      }
    },
  };
}

export function unreachableListProbe(): ListProbe {
  return {
    check: async (): Promise<ListCheck> => ({ httpStatus: UNANSWERED_STATUS, isAvailable: false }),
  };
}

async function headOf(body: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = body.getReader();
  const head = new Uint8Array(HEAD_BYTE_COUNT);
  let byteCount = 0;
  while (byteCount < HEAD_BYTE_COUNT) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    const piece = value.subarray(0, HEAD_BYTE_COUNT - byteCount);
    head.set(piece, byteCount);
    byteCount += piece.length;
  }
  await reader.cancel();
  return head.subarray(0, byteCount);
}
