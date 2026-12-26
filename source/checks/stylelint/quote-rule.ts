import type { Node } from 'postcss';
import type { StyleReport } from '#source/checks/stylelint/style-rule';
import { styleRule } from '#source/checks/stylelint/style-rule';

const SINGLE_QUOTED = String.raw`'(?:[^'"\\]|\\.)*'`;
const SINGLE_QUOTED_PATTERN = new RegExp(SINGLE_QUOTED, 'u');
const EVERY_SINGLE_QUOTED_PATTERN = new RegExp(SINGLE_QUOTED, 'gu');
export const quoteRule = styleRule('string-quotes', (root, report) => {
  root.walkAtRules((atRule) => {
    reportSingleQuotes(atRule, atRule.params, report, (fixed) => {
      atRule.assign({ params: fixed });
    });
  });
  root.walkRules((rule) => {
    reportSingleQuotes(rule, rule.selector, report, (fixed) => {
      rule.assign({ selector: fixed });
    });
  });
  root.walkDecls((declaration) => {
    reportSingleQuotes(declaration, declaration.value, report, (fixed) => {
      declaration.assign({ value: fixed });
    });
  });
});

function reportSingleQuotes(
  node: Node,
  text: string,
  report: StyleReport,
  write: (fixed: string) => void,
): void {
  if (!SINGLE_QUOTED_PATTERN.test(text)) {
    return;
  }
  report({
    fix: () => {
      write(text.replaceAll(EVERY_SINGLE_QUOTED_PATTERN, (quoted) => `"${quoted.slice(1, -1)}"`));
    },
    message: 'Write strings in style sheets with double quotes',
    node,
  });
}
