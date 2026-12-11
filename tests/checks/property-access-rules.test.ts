import { expect, test } from 'vitest';
import { bracketAccessProblems } from '#source/checks/property-access-rules';

const FILE_PATH = 'source/example.ts';

test('asks for a dot where a literal name sits in brackets', () => {
  const text = [
    "const part = activity.detail['part'];",
    'const kind = activity?.[`kind`];',
    "const name = record['displayName'];",
  ].join('\n');
  expect(bracketAccessProblems(FILE_PATH, text)).toEqual([
    `${FILE_PATH}:1 reads part with brackets, write .part instead`,
    `${FILE_PATH}:2 reads kind with brackets, write .kind instead`,
    `${FILE_PATH}:3 reads displayName with brackets, write .displayName instead`,
  ]);
});

test('keeps brackets where a dot cannot replace them', () => {
  const text = [
    "const header = headers['content-type'];",
    "const standard = schema['~standard'];",
    'const item = items[index];',
    'const first = items[0];',
    `const value = record[\`\${prefix}name\`];`,
    "type Mode = Attributes['inputMode'];",
    'const text = "[\'part\']";',
  ].join('\n');
  expect(bracketAccessProblems(FILE_PATH, text)).toEqual([]);
  expect(bracketAccessProblems('styles/main.css', "a['b']")).toEqual([]);
});
