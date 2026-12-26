import { expect, test } from 'vitest';
import { controlFlowProblems } from '#source/checks/control-flow-rules';

test('requires each condition to be negated individually', () => {
  expect(
    controlFlowProblems('sample.ts', 'if (!(payload.city || payload.state)) { return; }'),
  ).toStrictEqual(['sample.ts negates a logical group instead of negating each condition']);
});

test('accepts explicit negation of every required condition', () => {
  expect(
    controlFlowProblems('sample.ts', 'if (!payload.city || !payload.state) { return; }'),
  ).toStrictEqual([]);
});

test('asks for a switch when a ternary or an if compares with an enum member', () => {
  const text = [
    'const tone = look === CardLook.SHEET ? 1 : 2;',
    'if (progressStatus !== BidProgressStatus.PLACED) { report(); }',
    'const isPlaced = progressStatus === BidProgressStatus.PLACED;',
    'const big = size === Number.MAX_VALUE ? 1 : 2;',
    'if (kind === SyntaxKind.Block) { report(); }',
  ].join('\n');
  expect(controlFlowProblems('sample.ts', text)).toStrictEqual([
    'sample.ts chooses by look === CardLook.SHEET with a ternary instead of switch',
    'sample.ts branches on progressStatus !== BidProgressStatus.PLACED with if instead of switch',
  ]);
});
