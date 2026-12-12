import { styleRule } from '#source/checks/stylelint/style-rule';

const allowedBorderWords = new Set([
  'currentcolor',
  'dashed',
  'dotted',
  'double',
  'groove',
  'hidden',
  'inset',
  'none',
  'outset',
  'ridge',
  'solid',
  'transparent',
]);
export const borderRule = styleRule('border-value', (root, report) => {
  root.walkDecls(/^border/u, (declaration) => {
    if (declaration.prop.endsWith('-radius') || !hasInvalidBorderValue(declaration.value)) {
      return;
    }
    report({
      message: `Write ${declaration.prop} with rem lengths, a line style, and a color variable`,
      node: declaration,
    });
  });
});

function hasInvalidBorderValue(value: string): boolean {
  const withoutVariables = value.replaceAll(/var\([^)]*\)/gu, ' ');
  const withoutLengths = withoutVariables.replaceAll(/\d*\.?\d+rem\b/giu, ' ');
  if (/#[0-9a-f]{3,8}\b/iu.test(withoutLengths)) {
    return true;
  }
  if (/\b(?:hsl|hsla|hwb|lab|lch|oklab|oklch|rgb|rgba)\(/iu.test(withoutLengths)) {
    return true;
  }
  if (/\b(?:medium|thick|thin)\b/iu.test(withoutLengths)) {
    return true;
  }
  const words = withoutLengths.match(/[a-z]+/giu) ?? [];
  return words.some((word) => !allowedBorderWords.has(word.toLowerCase()));
}
