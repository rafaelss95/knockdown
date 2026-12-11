import { expect, test } from 'vitest';
import { bundleProblems } from '#source/checks/bundle-budget';
import { writeTree } from '#tests/temporary-files';

const BYTES_PER_KILOBYTE = 1024;
const LARGE_IN_BYTES = 307_200;
const OVER_BUDGET_COUNT = 3;
const RANDOM_BLOCK_IN_BYTES = 65_536;
const SMALL_IN_BYTES = BYTES_PER_KILOBYTE;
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

test('keeps the first script, the stylesheet, and every chunk under their budgets', async () => {
  const light = writeTree({
    'assets/index-1.css': noise(SMALL_IN_BYTES),
    'assets/index-1.js': noise(SMALL_IN_BYTES),
    'assets/logo.svg': noise(LARGE_IN_BYTES),
    'assets/lots-screen-1.js': noise(SMALL_IN_BYTES),
    'index.html': PAGE,
  });
  await expect(bundleProblems(light)).resolves.toEqual([]);
  const heavy = writeTree({
    'assets/index-1.css': noise(LARGE_IN_BYTES),
    'assets/index-1.js': noise(LARGE_IN_BYTES),
    'assets/lots-screen-1.js': noise(LARGE_IN_BYTES),
    'index.html': PAGE,
  });
  const problems = await bundleProblems(heavy);
  expect(problems).toHaveLength(OVER_BUDGET_COUNT);
  expect(problems.join('\n')).toMatch(/index-1\.js .+ the first script/u);
  expect(problems.join('\n')).toMatch(/index-1\.css .+ the stylesheet/u);
  expect(problems.join('\n')).toMatch(/lots-screen-1\.js .+ a chunk loaded on demand/u);
});

test('needs the page to load its first script', async () => {
  const root = writeTree({ 'assets/index-1.js': '', 'index.html': '<p>empty</p>' });
  await expect(bundleProblems(root)).resolves.toEqual([
    `${root}/index.html loads no script from assets`,
  ]);
});
