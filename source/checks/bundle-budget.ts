import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isFontFile, isJavaScriptFile } from '#source/checks/file-kinds';

const ASSETS_FOLDER = 'assets';
const BYTES_PER_KILOBYTE = 1024;
const CHUNK_BUDGET_IN_KILOBYTES = 45;
const FIRST_LOAD_BUDGET_IN_KILOBYTES = 205;
const FIRST_SCRIPT_BUDGET_IN_KILOBYTES = 130;
const FONT_BUDGET_IN_KILOBYTES = 35;
const HEADER_RULE_LIMIT = 100;
const HEADERS_FILE = '_headers';
const STYLESHEET_BUDGET_IN_KILOBYTES = 10;
const entryScriptPattern = /<script[^>]+src="\/assets\/(?<name>[^"]+\.js)"/u;
const headerRulePattern = /^\/(?<path>.+)$/gmu;
const preloadedScriptPattern =
  /<link[^>]+rel="modulepreload"[^>]+href="\/assets\/(?<name>[^"]+\.js)"/gu;
const stylesheetPattern = /<link[^>]+href="\/assets\/(?<name>[^"]+\.css)"/gu;

enum BundlePart {
  CHUNK = 'a chunk loaded on demand',
  FIRST_SCRIPT = 'the first script',
  OTHER = 'another file',
  STYLESHEET = 'the stylesheet',
}

export async function bundleProblems(distributionFolder: string): Promise<readonly string[]> {
  const page = readFileSync(join(distributionFolder, 'index.html'), 'utf8');
  const entry = entryScriptPattern.exec(page)?.groups?.name;
  if (entry == null) {
    return [`${distributionFolder}/index.html loads no script from ${ASSETS_FOLDER}`];
  }
  const firstScripts = new Set([entry, ...namesIn(page, preloadedScriptPattern)]);
  const stylesheets = new Set(namesIn(page, stylesheetPattern));
  const assets = readdirSync(join(distributionFolder, ASSETS_FOLDER));
  const fonts = assets.filter((name) => isFontFile(name));
  const problems = [
    ...headerProblems(distributionFolder, [...firstScripts, ...stylesheets, ...fonts]),
  ];
  let firstLoadInKilobytes = 0;
  let firstScriptInKilobytes = 0;
  for (const name of assets) {
    const part = partOf(name, firstScripts, stylesheets);
    const size = await gzippedKilobytes(join(distributionFolder, ASSETS_FOLDER, name));
    switch (part) {
      case BundlePart.CHUNK:
        problems.push(...sizeProblems(name, size, CHUNK_BUDGET_IN_KILOBYTES, part));
        break;
      case BundlePart.FIRST_SCRIPT:
        firstLoadInKilobytes += size;
        firstScriptInKilobytes += size;
        break;
      case BundlePart.OTHER:
        break;
      case BundlePart.STYLESHEET:
        firstLoadInKilobytes += size;
        problems.push(...sizeProblems(name, size, STYLESHEET_BUDGET_IN_KILOBYTES, part));
        break;
    }
  }
  problems.push(
    ...sizeProblems(
      [...firstScripts].join(' and '),
      firstScriptInKilobytes,
      FIRST_SCRIPT_BUDGET_IN_KILOBYTES,
      BundlePart.FIRST_SCRIPT,
    ),
  );
  for (const name of fonts) {
    const size =
      readFileSync(join(distributionFolder, ASSETS_FOLDER, name)).byteLength / BYTES_PER_KILOBYTE;
    firstLoadInKilobytes += size;
    if (size > FONT_BUDGET_IN_KILOBYTES) {
      problems.push(
        `${name} is ${size.toFixed(1)} kB, over the ${String(FONT_BUDGET_IN_KILOBYTES)} kB budget of a font; keep fewer characters or weights in it`,
      );
    }
  }
  if (firstLoadInKilobytes > FIRST_LOAD_BUDGET_IN_KILOBYTES) {
    problems.push(
      `the first load is ${firstLoadInKilobytes.toFixed(1)} kB, over its ${String(FIRST_LOAD_BUDGET_IN_KILOBYTES)} kB budget: the first script and the stylesheets gzipped, plus the fonts`,
    );
  }
  return problems;
}

function headerProblems(
  distributionFolder: string,
  firstFiles: readonly string[],
): readonly string[] {
  const path = join(distributionFolder, HEADERS_FILE);
  const headers = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const rules = new Set(
    [...headers.matchAll(headerRulePattern)].map((match) => match.groups?.path),
  );
  const problems = firstFiles
    .filter((name) => !rules.has(`${ASSETS_FOLDER}/${name}`))
    .map(
      (name) => `${name} has no cache rule in ${HEADERS_FILE}, so every visit asks for it again`,
    );
  if (rules.has(`${ASSETS_FOLDER}/*`)) {
    problems.push(
      `${HEADERS_FILE} caches every address under ${ASSETS_FOLDER}, also a missing file, which answers the page; name each file`,
    );
  }
  if (rules.size > HEADER_RULE_LIMIT) {
    problems.push(
      `${HEADERS_FILE} has ${String(rules.size)} rules, and Cloudflare reads ${String(HEADER_RULE_LIMIT)}`,
    );
  }
  return problems;
}

function namesIn(page: string, pattern: RegExp): readonly string[] {
  return [...page.matchAll(pattern)].map((match) => match.groups?.name ?? '');
}

function partOf(
  name: string,
  firstScripts: ReadonlySet<string>,
  stylesheets: ReadonlySet<string>,
): BundlePart {
  if (firstScripts.has(name)) {
    return BundlePart.FIRST_SCRIPT;
  }
  if (stylesheets.has(name)) {
    return BundlePart.STYLESHEET;
  }
  return isJavaScriptFile(name) ? BundlePart.CHUNK : BundlePart.OTHER;
}

function sizeProblems(
  name: string,
  size: number,
  budget: number,
  part: BundlePart,
): readonly string[] {
  return size > budget
    ? [
        `${name} is ${size.toFixed(1)} kB gzipped, over the ${String(budget)} kB budget of ${part}; load more of it on demand`,
      ]
    : [];
}

async function gzippedKilobytes(path: string): Promise<number> {
  const compressed = new Blob([readFileSync(path)])
    .stream()
    .pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(compressed).arrayBuffer();
  return bytes.byteLength / BYTES_PER_KILOBYTE;
}
