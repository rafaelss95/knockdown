import { expect, test } from 'vitest';
import { hoverTransformProblems } from '#source/checks/hover-transform-rules';

const FILE_PATH = 'source/client/main.css';

test('asks an element that moves on hover to let clicks through to the link', () => {
  const css = [
    '.card:hover .photo { transform: scale(1.1); }',
    '.row:hover > .icon, .row:focus .icon { transform: rotate(4deg); }',
    '.card:hover { transform: translateY(-1px); }',
    '.link:hover::after { transform: scaleX(1); }',
    '.card:hover .label { color: red; }',
  ].join('\n');
  expect(hoverTransformProblems(FILE_PATH, css)).toEqual([
    `${FILE_PATH} moves .photo on hover without pointer-events: none, so it can cover the link of its row or card`,
    `${FILE_PATH} moves .icon on hover without pointer-events: none, so it can cover the link of its row or card`,
  ]);
});

test('accepts a moving element that lets clicks through', () => {
  const css = [
    '.photo, .icon { pointer-events: none; }',
    '.card:hover .photo { transform: scale(1.1); }',
    '.row:hover > .icon { transform: rotate(4deg); }',
  ].join('\n');
  expect(hoverTransformProblems(FILE_PATH, css)).toEqual([]);
  expect(hoverTransformProblems('source/client/app.tsx', css)).toEqual([]);
});
