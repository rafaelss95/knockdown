import { describe, expect, test } from 'vitest';
import { importCycleProblems } from '#source/checks/import-rules';
import { writeTree } from '#tests/temporary-files';

describe('import cycle rules', () => {
  test('reports a hash import cycle between shop modules', () => {
    const root = writeTree({
      'source/alpha.ts': 'import "#source/beta";\n',
      'source/beta.ts': 'import "#source/alpha";\n',
      'tsconfig.json': JSON.stringify({
        compilerOptions: { paths: { '#source/*': ['./source/*'] } },
      }),
    });
    expect(importCycleProblems(root).length).toBeGreaterThan(0);
  });
  test('tracks cycles through from imports', () => {
    const root = writeTree({
      'source/alpha.ts': 'export { x } from "#source/beta";\n',
      'source/beta.ts': 'export { y } from "#source/alpha";\n',
      'tsconfig.json': JSON.stringify({
        compilerOptions: { paths: { '#source/*': ['./source/*'] } },
      }),
    });
    expect(importCycleProblems(root).length).toBeGreaterThan(0);
  });
  test('accepts this repository', () => {
    expect(importCycleProblems(process.cwd())).toEqual([]);
  });
});
