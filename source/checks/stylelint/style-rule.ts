import type { AtRule, Container, Node, Root, Rule } from 'postcss';
import stylelint from 'stylelint';

const RULE_NAMESPACE = 'knockdown';
const RULES_DOCUMENT_URL =
  'https://github.com/rafaelss95/knockdown/blob/main/docs/coding-standards.md';

export function styleRule(name: string, check: StyleCheck): stylelint.Plugin {
  const ruleName = `${RULE_NAMESPACE}/${name}`;
  const messages = stylelint.utils.ruleMessages(ruleName, { rejected: (detail: string) => detail });
  const rule: stylelint.RuleBase = (primaryOption: unknown) => (root, result) => {
    const isValid = stylelint.utils.validateOptions(result, ruleName, {
      actual: primaryOption,
      possible: [true],
    });
    if (!isValid) {
      return;
    }
    check(root, (problem) => {
      const found = {
        message: messages.rejected(problem.message),
        node: problem.node,
        result,
        ruleName,
      };
      stylelint.utils.report(problem.fix == null ? found : { ...found, fix: problem.fix });
    });
  };
  return stylelint.createPlugin(
    ruleName,
    Object.assign(rule, { messages, meta: { fixable: true, url: RULES_DOCUMENT_URL }, ruleName }),
  );
}

export function isAtRule(node: Container | undefined): node is AtRule {
  return node?.type === 'atrule';
}

export function styleContainers(root: Root): ReadonlyArray<StyleContainer> {
  const containers: StyleContainer[] = [root];
  root.walk((node) => {
    if (node.type === 'atrule' || node.type === 'rule') {
      containers.push(node);
    }
  });
  return containers;
}

export function styleRuleName(plugin: stylelint.Plugin): string {
  if ('ruleName' in plugin) {
    return plugin.ruleName;
  }
  return plugin.default?.ruleName ?? '';
}

export type StyleCheck = (root: Root, report: StyleReport) => void;

export type StyleContainer = AtRule | Root | Rule;

type StyleProblem = { fix?: () => void; message: string; node: Node };

export type StyleReport = (problem: StyleProblem) => void;
