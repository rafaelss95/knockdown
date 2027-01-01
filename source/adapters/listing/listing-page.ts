import { hexadecimalOrNull, numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { ListingPages } from '#source/application/ports';

const TAG_PATTERN = /<[^>]+>/gu;
const INLINE_SPACE_PATTERN = /[ \t\r\f\v]+/gu;
const ENTITY_PATTERN = /&(#\d+|#x[\da-f]+|[a-z]+);/giu;
const READ_TIMEOUT_IN_MILLISECONDS = 8000;
const HEX_PREFIX_LENGTH = 2;
const LAST_CODE_POINT_NUMBER = 1_114_111;
const MAXIMUM_PAGE_BYTE_COUNT = 1_600_000;
const MAXIMUM_PAGE_LENGTH = 400_000;
const FIRST_REDIRECT_STATUS = 300;
const LAST_REDIRECT_STATUS = 399;
const MAXIMUM_REDIRECT_COUNT = 5;
const NUMERIC_HOST_PATTERN = /^[\d.]+$|^0x/u;
const pageTypes = ['application/xhtml+xml', 'text/html', 'text/plain'] as const;
const privateSuffixes = ['internal', 'local', 'localhost'] as const;
const BLOCK_TAGS =
  /<\/?(?:br|p|div|li|tr|td|th|h[1-6]|section|article|header|footer|dt|dd)\b[^>]*>/giu;
const HIDDEN_BLOCKS = /<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/giu;
const META_CONTENT =
  /<meta\b[^>]*\b(?:property|name)=["'](?:og:title|og:description|description)["'][^>]*\bcontent=["']([^"']*)["'][^>]*>/giu;
const entities: Readonly<Record<string, string>> = {
  amp: '&',
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"',
};

export function listingPageSource(fetcher: typeof fetch): ListingPages {
  return {
    text: async (link): Promise<string | null> => {
      try {
        const response = await publicResponse(fetcher, link);
        if (response == null || !response.ok || !isPageType(response)) {
          return null;
        }
        const html = await boundedText(response);
        return html == null ? '' : pageText(html.slice(0, MAXIMUM_PAGE_LENGTH));
      } catch {
        return null;
      }
    },
  };
}

function isPublicAddress(address: string): boolean {
  if (!URL.canParse(address)) {
    return false;
  }
  const url = new URL(address);
  return isPlainWebAddress(url) && isPublicHost(url.hostname.toLowerCase());
}

function isPlainWebAddress(url: URL): boolean {
  const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
  return isWeb && url.port.length === 0 && url.username.length === 0;
}

function isPublicHost(host: string): boolean {
  return (
    host.includes('.') &&
    !host.startsWith('[') &&
    !NUMERIC_HOST_PATTERN.test(host) &&
    !privateSuffixes.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
  );
}

async function publicResponse(fetcher: typeof fetch, link: string): Promise<Response | null> {
  let address = link;
  for (let hop = 0; hop <= MAXIMUM_REDIRECT_COUNT; hop += 1) {
    if (!isPublicAddress(address)) {
      return null;
    }
    const response = await fetcher(address, {
      headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 Knockdown' },
      redirect: 'manual',
      signal: AbortSignal.timeout(READ_TIMEOUT_IN_MILLISECONDS),
    });
    const location = response.headers.get('Location');
    const isRedirect =
      response.status >= FIRST_REDIRECT_STATUS && response.status <= LAST_REDIRECT_STATUS;
    if (!isRedirect || location == null) {
      return response;
    }
    await response.body?.cancel();
    address = String(new URL(location, address));
  }
  return null;
}

function isPageType(response: Response): boolean {
  const contentType = (response.headers.get('Content-Type') ?? '').toLowerCase();
  return pageTypes.some((pageType) => contentType.startsWith(pageType));
}

async function boundedText(response: Response): Promise<string | null> {
  const reader = response.body?.getReader();
  if (reader == null) {
    return null;
  }
  const decoder = new TextDecoder();
  let text = '';
  let byteCount = 0;
  while (byteCount < MAXIMUM_PAGE_BYTE_COUNT) {
    const { done, value } = await reader.read();
    if (done) {
      return text + decoder.decode();
    }
    byteCount += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return text;
}

export function pageText(html: string): string {
  const metaTexts = [...html.matchAll(META_CONTENT)].map(([, content = '']) => content);
  const body = html
    .replaceAll(HIDDEN_BLOCKS, ' ')
    .replaceAll(BLOCK_TAGS, '\n')
    .replaceAll(TAG_PATTERN, ' ');
  const lines: string[] = [];
  for (const text of decoded([...metaTexts, body].join('\n')).split('\n')) {
    const line = text.replaceAll(INLINE_SPACE_PATTERN, ' ').trim();
    if (line.length > 0) {
      lines.push(line);
    }
  }
  return lines.join('\n');
}

function decoded(text: string): string {
  return text.replaceAll(ENTITY_PATTERN, (entity, name: string) => {
    if (!name.startsWith('#')) {
      return entities[name.toLowerCase()] ?? entity;
    }
    const isHexadecimal = name.startsWith('#x') || name.startsWith('#X');
    const codePoint = isHexadecimal
      ? hexadecimalOrNull(name.slice(HEX_PREFIX_LENGTH))
      : numberOrNull(name.slice(1));
    return codePoint == null || codePoint > LAST_CODE_POINT_NUMBER
      ? entity
      : String.fromCodePoint(codePoint);
  });
}
