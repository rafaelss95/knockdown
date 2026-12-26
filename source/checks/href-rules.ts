import { isHtmlFile } from '#source/checks/file-kinds';

const allowedHashHrefs = new Set(['#content']);

export function hrefProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isHtmlFile(filePath)) {
    return [];
  }
  const problems: string[] = [];
  const pattern = /<a\b([^>]*?)>/giu;
  for (const match of text.matchAll(pattern)) {
    const attributes = match[1] ?? '';
    const href = readHref(attributes);
    if (href == null) {
      continue;
    }
    if (href.includes('#')) {
      if (!allowedHashHrefs.has(href)) {
        problems.push(`${filePath} uses a hash href`);
      }
      continue;
    }
    if (isExternal(href)) {
      continue;
    }
    if (!href.startsWith('/')) {
      problems.push(`${filePath} uses a relative href`);
    }
  }
  return problems;
}

function readHref(attributes: string): string | null {
  const match = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/iu.exec(` ${attributes}`);
  return match?.[1] ?? match?.[2] ?? null;
}

function isExternal(href: string): boolean {
  return (
    href.startsWith('https://') ||
    href.startsWith('http://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  );
}
