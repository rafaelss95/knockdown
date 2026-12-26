import { join } from 'node:path';
import { expect, test } from 'vitest';
import { listFiles } from '#source/checks/files';
import { writeTree } from '#tests/temporary-files';

test('lists files outside skipped directories', () => {
  const root = writeTree({
    '.wrangler/state/skipped.txt': 'no',
    'a.txt': 'a',
    'b.txt': 'b',
    'coverage/skipped.txt': 'no',
    'nested/c.txt': 'c',
    'node_modules/skipped.txt': 'no',
  });
  expect(listFiles(root)).toStrictEqual([
    join(root, 'a.txt'),
    join(root, 'b.txt'),
    join(root, 'nested', 'c.txt'),
  ]);
});
