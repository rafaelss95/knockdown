import type { Container, Declaration } from 'postcss';
import { styleContainers, styleRule } from '#source/checks/stylelint/style-rule';

const MAXIMUM_ORDER_PASSES = 8;
const shorthandLonghands: Readonly<Record<string, ReadonlyArray<string>>> = {
  animation: ['animation-delay', 'animation-name', 'animation-play-state'],
  background: ['background-color'],
  border: [
    'border-bottom',
    'border-bottom-color',
    'border-color',
    'border-left',
    'border-right',
    'border-style',
    'border-top',
    'border-top-color',
  ],
  'border-bottom': ['border-bottom-color'],
  'border-radius': [],
  'border-top': ['border-top-color'],
  flex: ['flex-basis', 'flex-direction', 'flex-shrink', 'flex-wrap'],
  font: [
    'font-family',
    'font-size',
    'font-style',
    'font-variant-numeric',
    'font-weight',
    'line-height',
  ],
  gap: ['column-gap', 'row-gap'],
  inset: ['bottom', 'left', 'right', 'top'],
  margin: ['margin-bottom', 'margin-left', 'margin-right', 'margin-top'],
  overflow: ['overflow-x', 'overflow-y'],
  padding: ['padding-bottom', 'padding-inline', 'padding-left', 'padding-right', 'padding-top'],
  'text-decoration': ['text-decoration-color', 'text-decoration-line', 'text-decoration-thickness'],
  transition: ['transition-delay'],
};
export const propertyOrderRule = styleRule('property-order', (root, report) => {
  for (const container of styleContainers(root)) {
    const declarations = container.nodes?.filter((node) => node.type === 'decl') ?? [];
    const ordered = orderedDeclarations(declarations);
    const misplaced = declarations.findIndex(
      (declaration, index) => declaration !== ordered[index],
    );
    const expected = ordered[misplaced];
    const found = declarations[misplaced];
    if (expected == null || found == null) {
      continue;
    }
    report({
      fix: () => {
        placeDeclarations(container, declarations, ordered);
      },
      message: `Write ${expected.prop} before ${found.prop}, in alphabetical order that keeps shorthands ahead of their longhands`,
      node: found,
    });
  }
});

function orderedDeclarations(declarations: ReadonlyArray<Declaration>): ReadonlyArray<Declaration> {
  let current = declarations;
  for (let pass = 0; pass < MAXIMUM_ORDER_PASSES; pass += 1) {
    const next = withSafeOrder(withSortedCustomProperties(current));
    if (isSameOrder(next, current)) {
      return next;
    }
    current = next;
  }
  return current;
}

function isSameOrder(one: ReadonlyArray<Declaration>, other: ReadonlyArray<Declaration>): boolean {
  return one.every((declaration, index) => declaration === other[index]);
}

function withSortedCustomProperties(
  declarations: ReadonlyArray<Declaration>,
): ReadonlyArray<Declaration> {
  const custom = declarations
    .filter((declaration) => declaration.prop.startsWith('--'))
    .toSorted((one, other) => compareNames(one.prop, other.prop));
  let customIndex = 0;
  return declarations.map((declaration) => {
    if (!declaration.prop.startsWith('--')) {
      return declaration;
    }
    const next = custom[customIndex] ?? declaration;
    customIndex += 1;
    return next;
  });
}

function withSafeOrder(declarations: ReadonlyArray<Declaration>): ReadonlyArray<Declaration> {
  const ordered: Declaration[] = [];
  let segment: Declaration[] = [];
  for (const declaration of declarations) {
    if (segment.some((earlier) => propertiesConflict(earlier.prop, declaration.prop))) {
      ordered.push(...segment.toSorted((one, other) => compareNames(one.prop, other.prop)));
      segment = [];
    }
    segment.push(declaration);
  }
  ordered.push(...segment.toSorted((one, other) => compareNames(one.prop, other.prop)));
  return ordered;
}

function placeDeclarations(
  container: Container,
  declarations: ReadonlyArray<Declaration>,
  ordered: ReadonlyArray<Declaration>,
): void {
  const positions = declarations.map((declaration) => container.index(declaration));
  const spacings = declarations.map((declaration) => declaration.raws.before ?? '');
  for (const declaration of declarations) {
    declaration.remove();
  }
  for (const [index, declaration] of ordered.entries()) {
    declaration.assign({ raws: { ...declaration.raws, before: spacings[index] ?? '' } });
    const anchor = container.nodes?.[positions[index] ?? -1];
    if (anchor == null) {
      container.append(declaration);
      continue;
    }
    anchor.before(declaration);
  }
}

function propertiesConflict(one: string, other: string): boolean {
  return one === other || expandsTo(one).includes(other) || expandsTo(other).includes(one);
}

function expandsTo(name: string): ReadonlyArray<string> {
  const found = new Set<string>();
  const pending = [...(shorthandLonghands[name] ?? [])];
  for (let next = pending.pop(); next != null; next = pending.pop()) {
    if (found.has(next)) {
      continue;
    }
    found.add(next);
    pending.push(...(shorthandLonghands[next] ?? []));
  }
  return [...found];
}

function compareNames(one: string, other: string): number {
  if (one < other) {
    return -1;
  } else if (one > other) {
    return 1;
  }
  return 0;
}
