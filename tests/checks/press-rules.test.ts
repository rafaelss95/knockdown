import { expect, test } from 'vitest';
import { pressProblems } from '#source/checks/press-rules';

const FILE_PATH = 'source/client/main.css';

test('asks every clickable style for a press', () => {
  const css = [
    '.chip { cursor: pointer; }',
    '.row:has(.link) { cursor: pointer; }',
    '.check::after { cursor: pointer; }',
    '.button { cursor: pointer; }',
    '.button:active { transform: scale(0.96); }',
    '@media (--small-screen) { .tab { cursor: pointer; } }',
  ].join('\n');
  expect(pressProblems(FILE_PATH, css)).toEqual([
    `${FILE_PATH} makes .chip clickable with no :active press`,
    `${FILE_PATH} makes .row:has(.link) clickable with no :active press`,
    `${FILE_PATH} makes .check clickable with no :active press`,
    `${FILE_PATH} makes .tab clickable with no :active press`,
  ]);
});

test('accepts a press on the element or on a part inside it', () => {
  const css = [
    '.check::after { cursor: pointer; }',
    '.check:active > .check-box { transform: scale(0.9); }',
    '.row:has(.link), .chip { cursor: pointer; }',
    '.row:has(.link):active, .chip:active { filter: brightness(0.97); }',
  ].join('\n');
  expect(pressProblems(FILE_PATH, css)).toEqual([]);
  expect(pressProblems('source/client/main.ts', '.chip { cursor: pointer; }')).toEqual([]);
});
