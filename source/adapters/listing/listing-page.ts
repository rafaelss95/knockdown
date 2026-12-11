import type { ListingPages } from '#source/application/ports.ts';

const READ_TIMEOUT_IN_MILLISECONDS = 8000;
const HEX_PREFIX_LENGTH = 2;
const HEX_BASE = 16;
const MAXIMUM_PAGE_LENGTH = 400_000;
const blockTags =
  /<\/?(?:br|p|div|li|tr|td|th|h[1-6]|section|article|header|footer|dt|dd)\b[^>]*>/giu;
const hiddenBlocks = /<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/giu;
const metaContent =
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
    text: async (link) => {
      try {
        const response = await fetcher(link, {
          headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 Knockdown' },
          redirect: 'follow',
          signal: AbortSignal.timeout(READ_TIMEOUT_IN_MILLISECONDS),
        });
        if (!response.ok) {
          return null;
        }
        const html = await response.text();
        return pageText(html.slice(0, MAXIMUM_PAGE_LENGTH));
      } catch {
        return null;
      }
    },
  };
}

export function unreachableListingPages(): ListingPages {
  return { text: async () => null };
}

export function pageText(html: string): string {
  const meta = [...html.matchAll(metaContent)].map((match) => match[1] ?? '');
  const body = html
    .replaceAll(hiddenBlocks, ' ')
    .replaceAll(blockTags, '\n')
    .replaceAll(/<[^>]+>/gu, ' ');
  return decoded([...meta, body].join('\n'))
    .split('\n')
    .map((line) => line.replaceAll(/[ \t\r\f\v]+/gu, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

function decoded(text: string): string {
  return text.replaceAll(/&(#\d+|#x[\da-f]+|[a-z]+);/giu, (entity, name: string) => {
    if (name.startsWith('#x') || name.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(name.slice(HEX_PREFIX_LENGTH), HEX_BASE));
    }
    if (name.startsWith('#')) {
      return String.fromCodePoint(Number(name.slice(1)));
    }
    return entities[name.toLowerCase()] ?? entity;
  });
}
