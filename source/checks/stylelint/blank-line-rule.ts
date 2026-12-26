import type { StyleContainer, StyleReport } from '#source/checks/stylelint/style-rule';
import { styleContainers, styleRule } from '#source/checks/stylelint/style-rule';

const EXTRA_BLANK_LINES_PATTERN = /\n(?:[ \t]*\n){2,}/u;
const SINGLE_BLANK_LINE = '\n\n';
export const blankLineRule = styleRule('blank-lines', (root, report) => {
  for (const container of styleContainers(root)) {
    reportCrowdedBlocks(container, report);
    reportExtraBlankLines(container, report);
  }
});

function reportExtraBlankLines(container: StyleContainer, report: StyleReport): void {
  const closing = container.raws.after ?? '';
  if (EXTRA_BLANK_LINES_PATTERN.test(closing)) {
    report({
      fix: () => {
        container.assign({
          raws: {
            ...container.raws,
            after: closing.replace(EXTRA_BLANK_LINES_PATTERN, SINGLE_BLANK_LINE),
          },
        });
      },
      message: 'Keep at most one blank line before the end of a style block',
      node: container,
    });
  }
  container.each((node) => {
    const before = node.raws.before ?? '';
    if (!EXTRA_BLANK_LINES_PATTERN.test(before)) {
      return;
    }
    report({
      fix: () => {
        node.assign({
          raws: {
            ...node.raws,
            before: before.replace(EXTRA_BLANK_LINES_PATTERN, SINGLE_BLANK_LINE),
          },
        });
      },
      message: 'Keep at most one blank line between style statements',
      node,
    });
  });
}

function reportCrowdedBlocks(container: StyleContainer, report: StyleReport): void {
  container.each((node) => {
    const isBlock = node.type === 'atrule' || node.type === 'rule';
    const isFirstInSheet = container.type === 'root' && container.first === node;
    const before = node.raws.before ?? '';
    if (!isBlock || isFirstInSheet || before.includes('\n')) {
      return;
    }
    report({
      fix: () => {
        node.assign({ raws: { ...node.raws, before: `\n${before}` } });
      },
      message: 'Start every style block on its own line',
      node,
    });
  });
}
