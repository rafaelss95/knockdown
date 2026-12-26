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

export async function bundleProblems(distributionFolder: string): Promise<ReadonlyArray<string>> {
  const page = readFileSync(join(distributionFolder, 'index.html'), 'utf8');
  const entry = entryScriptPattern.exec(page)?.groups?.name;
  if (entry == null) {
    return [`${distributionFolder}/index.html loads no script from ${ASSETS_FOLDER}`];
  }
  const firstScripts = new Set([entry, ...namesIn(page, preloadedScriptPattern)]);
  const stylesheets = new Set(namesIn(page, stylesheetPattern));
  const assetsFolder = join(distributionFolder, ASSETS_FOLDER);
  const files: BundleFile[] = [];
  for (const name of readdirSync(assetsFolder)) {
    const part = partOf(name, firstScripts, stylesheets);
    files.push({ name, part, size: await gzippedKilobytes(join(assetsFolder, name)) });
  }
  const fonts = readdirSync(assetsFolder)
    .filter((name) => isFontFile(name))
    .map((name) => ({ name, size: kilobytes(join(assetsFolder, name)) }));
  const firstFiles = [...firstScripts, ...stylesheets, ...fonts.map((font) => font.name)];
  return [
    ...headerProblems(distributionFolder, firstFiles),
    ...files.flatMap((file) => partProblems(file)),
    ...sizeProblems(
      [...firstScripts].join(' and '),
      sizeOf(files, BundlePart.FIRST_SCRIPT),
      FIRST_SCRIPT_BUDGET_IN_KILOBYTES,
      BundlePart.FIRST_SCRIPT,
    ),
    ...fontProblems(fonts),
    ...firstLoadProblems(files, fonts),
  ];
}

function partProblems({ name, part, size }: BundleFile): ReadonlyArray<string> {
  switch (part) {
    case BundlePart.CHUNK:
      return sizeProblems(name, size, CHUNK_BUDGET_IN_KILOBYTES, part);
    case BundlePart.FIRST_SCRIPT:
    case BundlePart.OTHER:
      return [];
    case BundlePart.STYLESHEET:
      return sizeProblems(name, size, STYLESHEET_BUDGET_IN_KILOBYTES, part);
  }
}

function fontProblems(fonts: ReadonlyArray<SizedFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { name, size } of fonts) {
    if (size <= FONT_BUDGET_IN_KILOBYTES) {
      continue;
    }
    problems.push(
      `${name} is ${size.toFixed(1)} kB, over the ${String(FONT_BUDGET_IN_KILOBYTES)} kB budget of a font; keep fewer characters or weights in it`,
    );
  }
  return problems;
}

function firstLoadProblems(
  files: ReadonlyArray<BundleFile>,
  fonts: ReadonlyArray<SizedFile>,
): ReadonlyArray<string> {
  const size =
    sizeOf(files, BundlePart.FIRST_SCRIPT) +
    sizeOf(files, BundlePart.STYLESHEET) +
    totalSize(fonts);
  return size > FIRST_LOAD_BUDGET_IN_KILOBYTES
    ? [
        `the first load is ${size.toFixed(1)} kB, over its ${String(FIRST_LOAD_BUDGET_IN_KILOBYTES)} kB budget: the first script and the stylesheets gzipped, plus the fonts`,
      ]
    : [];
}

function sizeOf(files: ReadonlyArray<BundleFile>, part: BundlePart): number {
  return totalSize(files.filter((file) => file.part === part));
}

function totalSize(files: ReadonlyArray<SizedFile>): number {
  let size = 0;
  for (const file of files) {
    size += file.size;
  }
  return size;
}

function kilobytes(path: string): number {
  return readFileSync(path).byteLength / BYTES_PER_KILOBYTE;
}

function headerProblems(
  distributionFolder: string,
  firstFiles: ReadonlyArray<string>,
): ReadonlyArray<string> {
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

function namesIn(page: string, pattern: RegExp): ReadonlyArray<string> {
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
): ReadonlyArray<string> {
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

type BundleFile = PlacedFile & SizedFile;

type PlacedFile = { part: BundlePart };

type SizedFile = { name: string; size: number };
