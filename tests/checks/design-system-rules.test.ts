import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules';

const CLIENT = join('/repo', 'source', 'client');
const FEATURE = join(CLIENT, 'features', 'lots', 'lot-list.tsx');
const PART = join(CLIENT, 'design-system', 'figure-list.tsx');

test('lets features compose only design-system components', () => {
  expect(
    designSystemProblems(FEATURE, 'export const v = <Panel title="x"><Text /></Panel>;'),
  ).toStrictEqual([]);
  expect(designSystemProblems(FEATURE, 'export const v = <div><p>x</p></div>;')).toStrictEqual([
    `${FEATURE} renders a native <div>; compose design-system components`,
    `${FEATURE} renders a native <p>; compose design-system components`,
  ]);
  expect(designSystemProblems(FEATURE, 'export const v = <motion.li />;')).toStrictEqual([
    `${FEATURE} renders a native <motion.li>; compose design-system components`,
  ]);
  expect(
    designSystemProblems(FEATURE, 'export const v = <Text className="x" style={s} />;'),
  ).toStrictEqual([
    `${FEATURE} passes className; use design-system props instead`,
    `${FEATURE} passes style; use design-system props instead`,
  ]);
});

test('keeps features off the UI libraries and out of each other', () => {
  const library =
    "import { Menu } from '@base-ui/react/menu';\nimport { motion } from 'motion/react';";
  expect(designSystemProblems(FEATURE, library)).toStrictEqual([
    `${FEATURE} imports @base-ui/react/menu; wrap it in a design-system component`,
    `${FEATURE} imports motion/react; wrap it in a design-system component`,
  ]);
  const imports = [
    "import { A } from '#source/client/features/lots/lot-filters';",
    "import { B } from '#source/client/features/common/verdict-badge';",
    "import { C } from '#source/client/features/funnel/funnel-lanes';",
  ].join('\n');
  expect(designSystemProblems(FEATURE, imports)).toStrictEqual([
    `${FEATURE} imports the funnel feature; share it through features/common`,
  ]);
  const internal = "import { Surface } from '#source/client/design-system/surface';";
  expect(designSystemProblems(FEATURE, internal)).toStrictEqual([
    `${FEATURE} imports #source/client/design-system/surface, which is internal to the design system; use Panel, Note, Tile, or another named part`,
  ]);
  expect(designSystemProblems(join(CLIENT, 'design-system', 'note.tsx'), internal)).toStrictEqual(
    [],
  );
});

test('keeps the design system free of the app and its text in the typography primitives', () => {
  const imports = [
    "import { copy } from '#source/client/copy';",
    "import { Icon } from '#source/client/design-system/icon';",
    "import { lotPath } from '#source/client/paths';",
    "import { Shell } from '#source/client/features/shell/shell';",
    "import { useState } from 'react';",
  ].join('\n');
  const composite = join(CLIENT, 'design-system', 'figure-list.tsx');
  expect(designSystemProblems(composite, imports)).toStrictEqual([
    `${composite} imports #source/client/copy; the design system knows nothing of the app`,
    `${composite} imports #source/client/paths; the design system knows nothing of the app`,
    `${composite} imports #source/client/features/shell/shell; the design system knows nothing of the app`,
  ]);
  expect(
    designSystemProblems(PART, 'export const v = <section><h2>x</h2><p>y</p></section>;'),
  ).toStrictEqual([
    `${PART} renders a native <section>; compose it from the design-system primitives`,
    `${PART} renders a native <h2>; compose it from the design-system primitives`,
    `${PART} renders a native <h2>; use the typography primitives`,
    `${PART} renders a native <p>; compose it from the design-system primitives`,
    `${PART} renders a native <p>; use the typography primitives`,
  ]);
  const primitive = join(CLIENT, 'design-system', 'typography.tsx');
  expect(designSystemProblems(primitive, 'export const v = <p>x</p>;')).toStrictEqual([]);
  const field = join(CLIENT, 'design-system', 'text-input.tsx');
  expect(designSystemProblems(field, 'export const v = <label>x</label>;')).toStrictEqual([]);
  expect(designSystemProblems(join('/repo', 'source', 'domain', 'lot.ts'), '<p />')).toStrictEqual(
    [],
  );
  expect(designSystemProblems(join(CLIENT, 'main.css'), '<p />')).toStrictEqual([]);
  expect(
    designSystemProblems(join(CLIENT, 'router.tsx'), 'export const v = <div />;'),
  ).toStrictEqual([]);
});

test('lets only the primitives render native elements', () => {
  const composite = join(CLIENT, 'design-system', 'banner.tsx');
  expect(
    designSystemProblems(composite, 'export const v = <div><span>x</span></div>;'),
  ).toStrictEqual([
    `${composite} renders a native <div>; compose it from the design-system primitives`,
    `${composite} renders a native <span>; compose it from the design-system primitives`,
  ]);
  expect(
    designSystemProblems(composite, 'export const v = <Stack><Text>x</Text></Stack>;'),
  ).toStrictEqual([]);
  const primitive = join(CLIENT, 'design-system', 'layout.tsx');
  expect(designSystemProblems(primitive, 'export const v = <div />;')).toStrictEqual([]);
  const wizard = join(CLIENT, 'design-system', 'wizard.tsx');
  expect(designSystemProblems(wizard, 'export const v = <div />;')).toStrictEqual([
    `${wizard} renders a native <div>; compose it from the design-system primitives`,
  ]);
});

test('finds stylesheet classes that no design-system markup uses', () => {
  const css = [
    '/* .ghost {} */',
    '.panel { display: flex; }',
    '.panel-head .badge[data-tone="x"] { color: red; }',
    '.orphan { color: blue; }',
  ].join('\n');
  const markup = 'const a = "panel"; const b = `panel-head`; const c = \'badge\';';
  expect(strayClassProblems(css, markup)).toStrictEqual([
    'CSS class .orphan is not used by the design system',
  ]);
  expect(isClientStylesheet(join(CLIENT, 'main.css'))).toBe(true);
  expect(isClientStylesheet(join('/repo', 'archive', 'main.css'))).toBe(false);
  expect(isDesignSystemMarkup(PART)).toBe(true);
  expect(isDesignSystemMarkup(join(CLIENT, 'index.html'))).toBe(true);
  expect(isDesignSystemMarkup(FEATURE)).toBe(false);
});
