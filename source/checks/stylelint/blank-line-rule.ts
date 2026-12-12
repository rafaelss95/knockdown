import type { Container } from 'postcss';
import type { StyleReport } from '#source/checks/stylelint/style-rule';
import { styleContainers, styleRule } from '#source/checks/stylelint/style-rule';

const extraBlankLinesPattern = /\n(?:[ \t]*\n){2,}/u;
const SINGLE_BLANK_LINE = '\n\n';
export const blankLineRule = styleRule('blank-lines', (root, report) => {
  for (const container of styleContainers(root)) {
    reportCrowdedBlocks(container, report);
    reportExtraBlankLines(container, report);
  }
});

function reportExtraBlankLines(container: Container, report: StyleReport): void {
  const closing = container.raws.after ?? '';
  if (extraBlankLinesPattern.test(closing)) {
    report({
      fix: () => {
        container.assign({
          raws: {
            ...container.raws,
            after: closing.replace(extraBlankLinesPattern, SINGLE_BLANK_LINE),
          },
        });
      },
      message: 'Keep at most one blank line before the end of a style block',
      node: container,
    });
  }
  container.each((node) => {
    const before = node.raws.before ?? '';
    if (!extraBlankLinesPattern.test(before)) {
      return;
    }
    report({
      fix: () => {
        node.assign({
          raws: { ...node.raws, before: before.replace(extraBlankLinesPattern, SINGLE_BLANK_LINE) },
        });
      },
      message: 'Keep at most one blank line between style statements',
      node,
    });
  });
}

function reportCrowdedBlocks(container: Container, report: StyleReport): void {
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
