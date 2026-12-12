import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isJavaScriptFile } from '#source/checks/file-kinds';

const ASSETS_FOLDER = 'assets';
const BYTES_PER_KILOBYTE = 1024;
const CHUNK_BUDGET_IN_KILOBYTES = 45;
const ENTRY_SCRIPT_BUDGET_IN_KILOBYTES = 215;
const STYLESHEET_BUDGET_IN_KILOBYTES = 15;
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
  for (const name of readdirSync(join(distributionFolder, ASSETS_FOLDER))) {
    const budget = budgetOf(name, entry, stylesheets);
    if (budget == null) {
      continue;
    }
    const size = await gzippedKilobytes(join(distributionFolder, ASSETS_FOLDER, name));
    if (size > budget.kilobytes) {
      problems.push(
        `${name} is ${size.toFixed(1)} kB gzipped, over the ${String(budget.kilobytes)} kB budget of ${budget.part}; load more of it on demand`,
      );
    }
  }
  return problems;
}

function budgetOf(name: string, entry: string, stylesheets: ReadonlySet<string>): Budget | null {
  if (name === entry) {
    return { kilobytes: ENTRY_SCRIPT_BUDGET_IN_KILOBYTES, part: 'the first script' };
  }
  if (stylesheets.has(name)) {
    return { kilobytes: STYLESHEET_BUDGET_IN_KILOBYTES, part: 'the stylesheet' };
  }
  if (!isJavaScriptFile(name)) {
    return null;
  }
  return { kilobytes: CHUNK_BUDGET_IN_KILOBYTES, part: 'a chunk loaded on demand' };
}

async function gzippedKilobytes(path: string): Promise<number> {
  const compressed = new Blob([readFileSync(path)])
    .stream()
    .pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(compressed).arrayBuffer();
  return bytes.byteLength / BYTES_PER_KILOBYTE;
}

type Budget = { readonly kilobytes: number; readonly part: string };
