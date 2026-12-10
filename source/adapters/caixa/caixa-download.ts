import type { ListCheck, ListProbe } from '#source/application/ports.ts';
import { caixaListUrl } from '#source/adapters/caixa/caixa-format.ts';
import { decodeListFile, hasCaixaHeader } from '#source/adapters/caixa/caixa-list.ts';

const HEAD_BYTE_COUNT = 4096;
const UNANSWERED_STATUS = 0;

export function caixaListProbe(fetcher: typeof fetch): ListProbe {
  return {
    check: async (state) => {
      try {
        const response = await fetcher(caixaListUrl(state), {
          headers: { 'User-Agent': 'Knockdown' },
        });
        if (!response.ok || response.body == null) {
          return { isAvailable: false, status: response.status };
        }
        const head = decodeListFile(await headOf(response.body));
        return { isAvailable: hasCaixaHeader(head), status: response.status };
      } catch {
        return { isAvailable: false, status: UNANSWERED_STATUS };
      }
    },
  };
}

export function unreachableListProbe(): ListProbe {
  return {
    check: async (): Promise<ListCheck> => ({ isAvailable: false, status: UNANSWERED_STATUS }),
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
