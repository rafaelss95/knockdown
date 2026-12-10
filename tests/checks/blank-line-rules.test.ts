import { expect, test } from 'vitest';
import {
  blankLineInsideFunctionProblems,
  stripBlankLinesInsideFunctions,
} from '#source/checks/blank-line-rules.ts';

const EXPECTED_BLANK_LINE_COUNT = 4;
const filePath = 'sample.ts';

test('a blank line inside a function, method, arrow, and test fails', () => {
  const source = [
    'function read() {',
    '  const value = 1;',
    '',
    '  return value;',
    '}',
    '',
    'const reader = {',
    '  load() {',
    '    const value = 1;',
    '',
    '    return value;',
    '  },',
    '};',
    '',
    'const callback = () => {',
    '  const value = 1;',
    '',
    '  return value;',
    '};',
    '',
    'test("reads", () => {',
    '  const value = 1;',
    '',
    '  return value;',
    '});',
    '',
  ].join('\n');
  const problems = blankLineInsideFunctionProblems(filePath, source);
  expect(problems).toHaveLength(EXPECTED_BLANK_LINE_COUNT);
  const stripped = stripBlankLinesInsideFunctions(filePath, source);
  expect(blankLineInsideFunctionProblems(filePath, stripped)).toEqual([]);
  expect(stripped).toContain('function read() {\n  const value = 1;\n  return value;\n}');
  expect(stripped).toContain('const reader = {');
});

test('a blank line between functions stays', () => {
  const source = [
    'function read() {',
    '  return 1;',
    '}',
    '',
    'function write() {',
    '  return 1;',
    '}',
    '',
  ].join('\n');
  expect(blankLineInsideFunctionProblems(filePath, source)).toEqual([]);
  expect(stripBlankLinesInsideFunctions(filePath, source)).toBe(source);
});

test('a blank line inside a template stays', () => {
  const source = ['function read() {', '  return `one', '', 'two`;', '}', ''].join('\n');
  expect(blankLineInsideFunctionProblems(filePath, source)).toEqual([]);
});

test('an astro frontmatter function is checked', () => {
  const source = [
    '---',
    'function read() {',
    '  const value = 1;',
    '',
    '  return value;',
    '}',
    '---',
    '<p></p>',
    '',
  ].join('\n');
  expect(blankLineInsideFunctionProblems('page.astro', source).length).toBeGreaterThan(0);
  const stripped = stripBlankLinesInsideFunctions('page.astro', source);
  expect(blankLineInsideFunctionProblems('page.astro', stripped)).toEqual([]);
  expect(stripped.startsWith('---')).toBe(true);
});

test('a script in astro is checked', () => {
  const source = [
    '---',
    'const title = 1;',
    '---',
    '<script>',
    'function read() {',
    '  const value = 1;',
    '',
    '  return value;',
    '}',
    '</script>',
    '',
  ].join('\n');
  expect(blankLineInsideFunctionProblems('page.astro', source).length).toBeGreaterThan(0);
  const stripped = stripBlankLinesInsideFunctions('page.astro', source);
  expect(stripped).toContain('function read() {\n  const value = 1;\n  return value;\n}');
  expect(blankLineInsideFunctionProblems('page.astro', stripped)).toEqual([]);
});
