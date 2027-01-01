import { expect, test } from 'vitest';
import { bundleProblems } from '#source/checks/bundle-budget';
import { writeTree } from '#tests/temporary-files';

const HALF_FIRST_SCRIPT_CHARACTER_COUNT = 60_000;
const LARGE_IN_BYTES = 307_200;
const OVER_BUDGET_COUNT = 5;
const ENTRY_NEAR_BUDGET_CHARACTER_COUNT = 111_500;
const FONT_NEAR_BUDGET_CHARACTER_COUNT = 23_600;
const STYLESHEET_NEAR_BUDGET_CHARACTER_COUNT = 8280;
const RANDOM_BLOCK_IN_BYTES = 65_536;
const SMALL_IN_BYTES = 1024;
const HEADERS = [
  '/assets/index-1.css',
  '/assets/index-1.js',
  '/assets/latin-extended.woff2',
  '/assets/latin.woff2',
]
  .map((path) => `${path}\n  Cache-Control: immutable\n`)
  .join('');
const PAGE =
  '<script type="module" crossorigin src="/assets/index-1.js"></script><link rel="stylesheet" crossorigin href="/assets/index-1.css">';

function noise(byteCount: number): string {
  const parts: string[] = [];
  for (let start = 0; start < byteCount; start += RANDOM_BLOCK_IN_BYTES) {
    const bytes = crypto.getRandomValues(
      new Uint8Array(Math.min(RANDOM_BLOCK_IN_BYTES, byteCount - start)),
    );
    parts.push(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''));
  }
  return parts.join('');
}

test('keeps the first script, the stylesheet, every chunk, and every font under their budgets', async () => {
  const light = writeTree({
    _headers: HEADERS,
    'assets/index-1.css': noise(SMALL_IN_BYTES),
    'assets/index-1.js': noise(SMALL_IN_BYTES),
    'assets/latin.woff2': noise(SMALL_IN_BYTES),
    'assets/logo.svg': noise(LARGE_IN_BYTES),
    'assets/lots-screen-1.js': noise(SMALL_IN_BYTES),
    'index.html': PAGE,
  });
  await expect(bundleProblems(light)).resolves.toStrictEqual([]);
  const heavy = writeTree({
    _headers: HEADERS,
    'assets/index-1.css': noise(LARGE_IN_BYTES),
    'assets/index-1.js': noise(LARGE_IN_BYTES),
    'assets/latin.woff2': noise(LARGE_IN_BYTES),
    'assets/lots-screen-1.js': noise(LARGE_IN_BYTES),
    'index.html': PAGE,
  });
  const problems = await bundleProblems(heavy);
  expect(problems).toHaveLength(OVER_BUDGET_COUNT);
  expect(problems.join('\n')).toMatch(/index-1\.js .+ the first script/u);
  expect(problems.join('\n')).toMatch(/index-1\.css .+ the stylesheet/u);
  expect(problems.join('\n')).toMatch(/lots-screen-1\.js .+ a chunk loaded on demand/u);
  expect(problems.join('\n')).toMatch(/latin\.woff2 .+ a font/u);
  expect(problems.join('\n')).toMatch(/the first load is/u);
});

test('adds the first script, the stylesheet, and the fonts into one first load budget', async () => {
  const root = writeTree({
    _headers: HEADERS,
    'assets/index-1.css': noise(STYLESHEET_NEAR_BUDGET_CHARACTER_COUNT),
    'assets/index-1.js': noise(ENTRY_NEAR_BUDGET_CHARACTER_COUNT),
    'assets/latin-extended.woff2': noise(FONT_NEAR_BUDGET_CHARACTER_COUNT),
    'assets/latin.woff2': noise(FONT_NEAR_BUDGET_CHARACTER_COUNT),
    'index.html': PAGE,
  });
  const problems = await bundleProblems(root);
  expect(problems).toHaveLength(1);
  const [firstLoad] = problems;
  expect(firstLoad).toMatch(/^the first load is \d+\.\d kB, over its 205 kB budget/u);
});

test('needs the page to load its first script', async () => {
  const root = writeTree({ 'assets/index-1.js': '', 'index.html': '<p>empty</p>' });
  await expect(bundleProblems(root)).resolves.toStrictEqual([
    `${root}/index.html loads no script from assets`,
  ]);
});

test('counts the scripts the page preloads as part of the first script', async () => {
  const root = writeTree({
    _headers: `${HEADERS}/assets/vendor-1.js\n  Cache-Control: immutable\n`,
    'assets/index-1.css': noise(SMALL_IN_BYTES),
    'assets/index-1.js': noise(HALF_FIRST_SCRIPT_CHARACTER_COUNT),
    'assets/vendor-1.js': noise(HALF_FIRST_SCRIPT_CHARACTER_COUNT),
    'index.html': `${PAGE}<link rel="modulepreload" crossorigin href="/assets/vendor-1.js">`,
  });
  const problems = await bundleProblems(root);
  expect(problems).toHaveLength(1);
  const [firstScript] = problems;
  expect(firstScript).toMatch(/^index-1\.js and vendor-1\.js is .+ the first script/u);
});

test('keeps a cache rule for each first file and none for a file that may be missing', async () => {
  const files = {
    'assets/index-1.css': noise(SMALL_IN_BYTES),
    'assets/index-1.js': noise(SMALL_IN_BYTES),
    'assets/latin.woff2': noise(SMALL_IN_BYTES),
    'index.html': PAGE,
  };
  const uncached = await bundleProblems(writeTree(files));
  expect(uncached.map((problem) => problem.split(' ').at(0))).toStrictEqual([
    'index-1.js',
    'index-1.css',
    'latin.woff2',
  ]);
  const carelessProblems = await bundleProblems(
    writeTree({ ...files, _headers: `${HEADERS}/assets/*\n  Cache-Control: immutable\n` }),
  );
  expect(carelessProblems).toHaveLength(1);
  const [wideRule] = carelessProblems;
  expect(wideRule).toMatch(/also a missing file/u);
  const crowded = await bundleProblems(
    writeTree({
      ...files,
      _headers: `${HEADERS}${Array.from({ length: 100 }, (_item, index) => `/page-${String(index)}\n`).join('')}`,
    }),
  );
  expect(crowded).toHaveLength(1);
  const [ruleCount] = crowded;
  expect(ruleCount).toMatch(/has 104 rules, and Cloudflare reads 100/u);
});
