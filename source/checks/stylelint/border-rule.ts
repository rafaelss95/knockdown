import { styleRule } from '#source/checks/stylelint/style-rule';

const BORDER_PROPERTY_PATTERN = /^border/u;
const VARIABLE_PATTERN = /var\([^)]*\)/gu;
const REM_LENGTH_PATTERN = /\d*\.?\d+rem\b/giu;
const HEX_COLOR_PATTERN = /#[0-9a-f]{3,8}\b/iu;
const WORD_PATTERN = /[a-z]+/giu;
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
  root.walkDecls(BORDER_PROPERTY_PATTERN, (declaration) => {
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
  const withoutVariables = value.replaceAll(VARIABLE_PATTERN, ' ');
  const withoutLengths = withoutVariables.replaceAll(REM_LENGTH_PATTERN, ' ');
  if (HEX_COLOR_PATTERN.test(withoutLengths)) {
    return true;
  }
  const words = withoutLengths.match(WORD_PATTERN) ?? [];
  return words.some((word) => !allowedBorderWords.has(word.toLowerCase()));
}
