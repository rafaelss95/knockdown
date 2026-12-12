import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isFontFile, isJavaScriptFile } from '#source/checks/file-kinds';

const ASSETS_FOLDER = 'assets';
const BYTES_PER_KILOBYTE = 1024;
const CHUNK_BUDGET_IN_KILOBYTES = 45;
const ENTRY_SCRIPT_BUDGET_IN_KILOBYTES = 185;
const FIRST_LOAD_BUDGET_IN_KILOBYTES = 255;
const FONT_BUDGET_IN_KILOBYTES = 35;
const FONTS_FOLDER = 'fonts';
const STYLESHEET_BUDGET_IN_KILOBYTES = 10;
const entryScriptPattern = /<script[^>]+src="\/assets\/(?<name>[^"]+\.js)"/u;
const stylesheetPattern = /<link[^>]+href="\/assets\/(?<name>[^"]+\.css)"/gu;

export async function bundleProblems(distributionFolder: string): Promise<readonly string[]> {
  const page = readFileSync(join(distributionFolder, 'index.html'), 'utf8');
  const entry = entryScriptPattern.exec(page)?.groups?.name;
  if (entry == null) {
    return [`${distributionFolder}/index.html loads no script from ${ASSETS_FOLDER}`];
  }
  const stylesheets = new Set(
    [...page.matchAll(stylesheetPattern)].map((match) => match.groups?.name ?? ''),
  );
  const problems: string[] = [];
  let firstLoadInKilobytes = 0;
  for (const name of readdirSync(join(distributionFolder, ASSETS_FOLDER))) {
    const budget = budgetOf(name, entry, stylesheets);
    if (budget == null) {
      continue;
    }
    const size = await gzippedKilobytes(join(distributionFolder, ASSETS_FOLDER, name));
    if (budget.isFirstLoad) {
      firstLoadInKilobytes += size;
    }
    if (size > budget.kilobytes) {
      problems.push(
        `${name} is ${size.toFixed(1)} kB gzipped, over the ${String(budget.kilobytes)} kB budget of ${budget.part}; load more of it on demand`,
      );
    }
  }
  for (const name of fontNames(distributionFolder)) {
    const size =
      readFileSync(join(distributionFolder, FONTS_FOLDER, name)).byteLength / BYTES_PER_KILOBYTE;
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

function fontNames(distributionFolder: string): readonly string[] {
  const folder = join(distributionFolder, FONTS_FOLDER);
  return existsSync(folder) ? readdirSync(folder).filter((name) => isFontFile(name)) : [];
}

function budgetOf(name: string, entry: string, stylesheets: ReadonlySet<string>): Budget | null {
  if (name === entry) {
    return {
      isFirstLoad: true,
      kilobytes: ENTRY_SCRIPT_BUDGET_IN_KILOBYTES,
      part: 'the first script',
    };
  }
  if (stylesheets.has(name)) {
    return { isFirstLoad: true, kilobytes: STYLESHEET_BUDGET_IN_KILOBYTES, part: 'the stylesheet' };
  }
  if (!isJavaScriptFile(name)) {
    return null;
  }
  return {
    isFirstLoad: false,
    kilobytes: CHUNK_BUDGET_IN_KILOBYTES,
    part: 'a chunk loaded on demand',
  };
}

async function gzippedKilobytes(path: string): Promise<number> {
  const compressed = new Blob([readFileSync(path)])
    .stream()
    .pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(compressed).arrayBuffer();
  return bytes.byteLength / BYTES_PER_KILOBYTE;
}

type Budget = { isFirstLoad: boolean; kilobytes: number; part: string };
