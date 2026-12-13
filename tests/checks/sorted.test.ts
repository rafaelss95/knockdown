import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { listFiles } from '#source/checks/files';
import { checkScriptProblems, checkSorted, workflowStepProblems } from '#source/checks/sorted';
import { repositoryRoot } from '#tests/repository-root';
import { writeTree } from '#tests/temporary-files';

const readme = '<!-- sort:names -->\n\n- alpha\n- beta\n\n<!-- /sort:names -->\n';
const gitignore = '*.log\n.env\n';
const REPOSITORY_SORT_CHECK_TIMEOUT_IN_MILLISECONDS = 30_000;

describe('sorted files', () => {
  test(
    'accepts this repository',
    () => {
      expect(checkSorted(repositoryRoot())).toEqual([]);
    },
    REPOSITORY_SORT_CHECK_TIMEOUT_IN_MILLISECONDS,
  );
  test('lists files outside skipped directories', () => {
    const root = writeTree({
      '.wrangler/state/skipped.txt': 'no',
      'a.txt': 'a',
      'b.txt': 'b',
      'coverage/skipped.txt': 'no',
      'nested/c.txt': 'c',
      'node_modules/skipped.txt': 'no',
    });
    expect(listFiles(root)).toEqual([
      join(root, 'a.txt'),
      join(root, 'b.txt'),
      join(root, 'nested', 'c.txt'),
    ]);
  });
  test('checks json keys, including nested objects and arrays', () => {
    const root = writeTree({
      '.gitignore': gitignore,
      'README.md': readme,
      'data.json': '{ "alpha": [1, null, "text", true, { "beta": 2 }], "gamma": false }\n',
      'package-lock.json': '{ "zeta": 1, "alpha": 2 }\n',
      'wrong.json': '{ "zeta": { "beta": 1, "alpha": 2 }, "alpha": 1 }\n',
    });
    const problems = checkSorted(root);
    expect(
      problems.some((problem) => problem.includes('wrong.json') && problem.includes('not sorted')),
    ).toBe(true);
    expect(problems.some((problem) => problem.includes('package-lock.json'))).toBe(false);
    expect(problems.some((problem) => problem.includes('data.json'))).toBe(false);
  });
  test('reports invalid json and missing repository files', () => {
    const root = writeTree({ 'broken.json': '{' });
    const problems = checkSorted(root);
    expect(
      problems.some(
        (problem) => problem.includes('broken.json') && problem.includes('not valid JSON'),
      ),
    ).toBe(true);
    expect(problems.some((problem) => problem.endsWith('.gitignore is missing'))).toBe(true);
    expect(problems.some((problem) => problem.endsWith('README.md is missing'))).toBe(true);
  });
  test('checks gitignore entries and readme lists', () => {
    const unsortedGitignore = writeTree({ '.gitignore': '.env\n*.log\n', 'README.md': readme });
    expect(checkSorted(unsortedGitignore).some((problem) => problem.includes('not sorted'))).toBe(
      true,
    );
    const missingEnd = writeTree({
      '.gitignore': gitignore,
      'README.md': '<!-- sort:names -->\n- alpha\n',
    });
    expect(
      checkSorted(missingEnd).some((problem) =>
        problem.includes('missing the names sort end marker'),
      ),
    ).toBe(true);
    const unsortedList = writeTree({
      '.gitignore': gitignore,
      'README.md': '<!-- sort:names -->\n- beta\n- alpha\n<!-- /sort:names -->\n',
    });
    expect(
      checkSorted(unsortedList).some((problem) => problem.includes('names is not sorted')),
    ).toBe(true);
    const table = writeTree({
      '.gitignore': gitignore,
      'README.md': [
        '<!-- sort:sources -->',
        '| Source | Note |',
        '| --- | --- |',
        '| Zulu | later |',
        '| Alpha | earlier |',
        '<!-- /sort:sources -->',
        '',
      ].join('\n'),
    });
    expect(checkSorted(table).some((problem) => problem.includes('sources is not sorted'))).toBe(
      true,
    );
  });
  test('checks sorted string literal arrays when entries are sortable tokens', () => {
    const root = writeTree({
      '.gitignore': gitignore,
      'README.md': readme,
      'source/checks/sample-rules.ts': [
        'const PREFIXES = ["is", "can", "has"] as const;',
        'const ARGV = ["git", "log", "--help"];',
        'const TAGS = new Set(["zulu", "alpha"]);',
        '',
      ].join('\n'),
    });
    expect(listFiles(root).some((filePath) => filePath.endsWith('sample-rules.ts'))).toBe(true);
    const problems = checkSorted(root);
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/PREFIXES entries are not sorted: is, can, has/),
      ]),
    );
    expect(problems.some((problem) => problem.includes('ARGV'))).toBe(false);
    expect(
      problems.some(
        (problem) =>
          problem.includes('TAGS entries are not sorted') && problem.includes('zulu, alpha'),
      ),
    ).toBe(true);
  });
  test('checks the attributes of each element between spreads', () => {
    const root = writeTree({
      '.gitignore': gitignore,
      'README.md': readme,
      'source/client/sample.tsx': [
        'export const view = (',
        '  <>',
        '    <Panel title="a" look={look} />',
        '    <Panel look={look} title="a" />',
        '    <Panel title="a" {...rest} look={look} />',
        '    <div className="panel panel-media" />',
        '    <div className="panel-media panel" />',
        '  </>',
        ');',
        '',
      ].join('\n'),
    });
    const sample = join(root, 'source', 'client', 'sample.tsx');
    expect(checkSorted(root)).toEqual([
      `${sample}:3 <Panel> attributes are not sorted: title, look`,
      `${sample}:7 class names are not sorted: panel-media panel`,
    ]);
  });
  test('checks enum members and type fields', () => {
    const root = writeTree({
      '.gitignore': gitignore,
      'README.md': readme,
      'members.ts': [
        "const zebra = 'zebra';",
        "const alpha = 'alpha';",
        'enum Computed {',
        "  [zebra] = 'zebra',",
        "  [alpha] = 'alpha',",
        '}',
        "type Quoted = { beta: string; 'alpha': string };",
        'enum Letters {',
        "  Zebra = 'zebra',",
        "  Alpha = 'alpha',",
        '}',
        'enum Numbers {',
        '  2,',
        '  1,',
        '}',
        'type Ordered = { alpha: string; zeta: string };',
        'type Unordered = { zeta: string; alpha: string };',
        'type Callback = { (value: string): void };',
        'type Dictionary = { [key: string]: string };',
        'type Action = { zeta: string; run(): void };',
        '',
      ].join('\n'),
      'view.tsx': "export const label = 'view';\n",
    });
    const problems = checkSorted(root);
    expect(
      problems.some((problem) => problem.includes('Computed') && problem.includes('not sorted')),
    ).toBe(true);
    expect(
      problems.some((problem) => problem.includes('Letters') && problem.includes('not sorted')),
    ).toBe(true);
    expect(
      problems.some((problem) => problem.includes('Numbers') && problem.includes('not sorted')),
    ).toBe(true);
    expect(
      problems.some((problem) => problem.includes('Unordered') && problem.includes('not sorted')),
    ).toBe(true);
    expect(problems.some((problem) => problem.includes('Ordered'))).toBe(false);
    expect(problems.some((problem) => problem.includes('Callback'))).toBe(false);
    expect(problems.some((problem) => problem.includes('Dictionary'))).toBe(false);
    expect(problems.some((problem) => problem.includes('Action'))).toBe(false);
  });
});

test('keeps the steps of the check script and of each workflow in order', () => {
  expect(checkScriptProblems('{ "check": "npm run lint && npm run check:source" }')).toEqual([
    'package.json check runs npm run lint, npm run check:source out of order',
  ]);
  expect(checkScriptProblems('{ "check": "npm run check:source && npm run lint" }')).toEqual([]);
  const workflow = [
    '    steps:',
    '      - run: npm ci',
    '      - run: npm test',
    '      - run: npm run lint',
    '  other:',
  ].join('\n');
  expect(workflowStepProblems('ci.yml', workflow)).toEqual([
    'ci.yml runs npm test, npm run lint out of order',
  ]);
  expect(workflowStepProblems('ci.yml', workflow.replace('npm test', 'npm run check'))).toEqual([]);
  expect(
    workflowStepProblems(
      'ci.yml',
      workflow.replace('      - run: npm ci', '      - uses: ./.github/actions/setup'),
    ),
  ).toEqual(['ci.yml runs npm test, npm run lint out of order']);
});
