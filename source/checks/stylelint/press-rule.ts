import { styleRule } from '#source/checks/stylelint/style-rule';

const ACTIVE = ':active';
const PSEUDO_ELEMENT_PATTERN = /::(?:after|before)$/u;
export const pressRule = styleRule('press-feedback', (root, report) => {
  const pressed: string[] = [];
  root.walkRules((rule) => {
    pressed.push(...rule.selectors.filter((selector) => selector.includes(ACTIVE)));
  });
  root.walkRules((rule) => {
    const isClickable = rule.some(
      (node) => node.type === 'decl' && node.prop === 'cursor' && node.value === 'pointer',
    );
    if (!isClickable) {
      return;
    }
    for (const selector of rule.selectors) {
      if (selector.includes(ACTIVE)) {
        continue;
      }
      const target = selector.replace(PSEUDO_ELEMENT_PATTERN, '');
      if (pressed.some((active) => active.startsWith(`${target}${ACTIVE}`))) {
        continue;
      }
      report({
        message: `Give ${target} an ${ACTIVE} press, since its pointer cursor makes it clickable`,
        node: rule,
      });
    }
  });
});
