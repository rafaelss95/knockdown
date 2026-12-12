import { styleRule } from '#source/checks/stylelint/style-rule';

export const fontFamilyRule = styleRule('single-font-family', (root, report) => {
  const families = new Set<string>();
  root.walkDecls('font-family', (declaration) => {
    const family = declaration.value.trim().toLowerCase();
    families.add(family);
    if (families.size > 1) {
      report({
        message: `Use one font per style sheet instead of adding ${family}`,
        node: declaration,
      });
    }
  });
});
