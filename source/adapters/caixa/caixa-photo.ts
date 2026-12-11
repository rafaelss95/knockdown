import type { PhotoSource } from '#source/application/ports';
import { caixaPhotoUrl } from '#source/adapters/caixa/caixa-format';

const READ_TIMEOUT_IN_MILLISECONDS = 8000;
const MAXIMUM_PHOTO_BYTES = 5_000_000;
const IMAGE_TYPE_PREFIX = 'image/';
const SECURE_PROTOCOL = 'https:';

export function caixaPhotoSource(fetcher: typeof fetch): PhotoSource {
  const allowedHost = new URL(caixaPhotoUrl('0')).hostname;
  return {
    download: async (link) => {
      if (!isAllowedLink(link, allowedHost)) {
        return null;
      }
      try {
        const response = await fetcher(link, {
          headers: { Accept: 'image/*', 'User-Agent': 'Mozilla/5.0 Knockdown' },
          redirect: 'follow',
          signal: AbortSignal.timeout(READ_TIMEOUT_IN_MILLISECONDS),
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.startsWith(IMAGE_TYPE_PREFIX)) {
          return null;
        }
        const content = new Uint8Array(await response.arrayBuffer());
        return content.length > MAXIMUM_PHOTO_BYTES ? null : { content, contentType };
      } catch {
        return null;
      }
    },
  };
}

export function unreachablePhotos(): PhotoSource {
  return { download: async () => null };
}

function isAllowedLink(link: string, allowedHost: string): boolean {
  if (!URL.canParse(link)) {
    return false;
  }
  const url = new URL(link);
  return url.protocol === SECURE_PROTOCOL && url.hostname === allowedHost;
}
