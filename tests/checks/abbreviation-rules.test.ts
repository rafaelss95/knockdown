import { expect, test } from 'vitest';
import { abbreviationProblems } from '#source/checks/abbreviation-rules';

const FILE_PATH = 'tests/example.ts';
const button = ['b', 'tn'].join('');
const message = ['m', 'sg'].join('');
const script = ['j', 's'].join('');

test('reports an abbreviation once per file', () => {
  expect(
    abbreviationProblems(FILE_PATH, `const ${button} = 1;\nconst other = ${button} + ${message};`),
  ).toEqual([
    `${FILE_PATH} uses the abbreviation ${button}`,
    `${FILE_PATH} uses the abbreviation ${message}`,
  ]);
  expect(abbreviationProblems(FILE_PATH, `const ${script} = 1;`)).toEqual([
    `${FILE_PATH} uses the abbreviation ${script}`,
  ]);
});

test('leaves package names, file extensions, and addresses alone', () => {
  const text = [
    `import { faker } from '@faker-${script}/faker/locale/pt_BR';`,
    `import { createSignal } from 'solid-${script}';`,
    `const file = 'route.${script}';`,
    `const link = 'https://example.test/${button}';`,
  ].join('\n');
  expect(abbreviationProblems(FILE_PATH, text)).toEqual([]);
});

test('leaves only the two SQLite pragma functions that end in the abbreviation alone', () => {
  const information = ['in', 'fo'].join('');
  expect(
    abbreviationProblems(
      FILE_PATH,
      `const columns = 'SELECT name FROM pragma_table_${information}(?) JOIN pragma_index_${information}(?)';`,
    ),
  ).toEqual([]);
  expect(abbreviationProblems(FILE_PATH, `const query = 'pragma_view_${information}';`)).toEqual([
    `${FILE_PATH} uses the abbreviation ${information}`,
  ]);
});
