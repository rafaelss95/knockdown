import { styleRule } from '#source/checks/stylelint/style-rule';

const SPACE_PATTERN = /\s+/gu;
const customMediaDefinitions = [
  '--large-screen (min-width: 80rem)',
  '--medium-screen (max-width: 79.9375rem)',
  '--small-screen (max-width: 45rem)',
] as const;
export const breakpointRule = styleRule('breakpoint-definitions', (root, report) => {
  const defined = new Set<string>();
  root.walkAtRules('custom-media', (atRule) => {
    defined.add(atRule.params.replaceAll(SPACE_PATTERN, ' ').trim());
  });
  for (const definition of customMediaDefinitions) {
    if (defined.has(definition)) {
      continue;
    }
    report({ message: `Define the breakpoint @custom-media ${definition}`, node: root });
  }
});
