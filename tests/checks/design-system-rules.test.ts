import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  designSystemProblems,
  isClientStylesheet,
  isDesignSystemMarkup,
  strayClassProblems,
} from '#source/checks/design-system-rules';

const client = join('/repo', 'source', 'client');
const feature = join(client, 'features', 'lots', 'lot-list.tsx');
const part = join(client, 'design-system', 'figure-list.tsx');

test('lets features compose only design-system components', () => {
  expect(
    designSystemProblems(feature, 'export const v = <Panel title="x"><Text /></Panel>;'),
  ).toEqual([]);
  expect(designSystemProblems(feature, 'export const v = <div><p>x</p></div>;')).toEqual([
    `${feature} renders a native <div>; compose design-system components`,
    `${feature} renders a native <p>; compose design-system components`,
  ]);
  expect(designSystemProblems(feature, 'export const v = <motion.li />;')).toEqual([
    `${feature} renders a native <motion.li>; compose design-system components`,
  ]);
  expect(
    designSystemProblems(feature, 'export const v = <Text className="x" style={s} />;'),
  ).toEqual([
    `${feature} passes className; use design-system props instead`,
    `${feature} passes style; use design-system props instead`,
  ]);
});

test('keeps features off the UI libraries and out of each other', () => {
  const library =
    "import { Menu } from '@base-ui/react/menu';\nimport { motion } from 'motion/react';";
  expect(designSystemProblems(feature, library)).toEqual([
    `${feature} imports @base-ui/react/menu; wrap it in a design-system component`,
    `${feature} imports motion/react; wrap it in a design-system component`,
  ]);
  const imports = [
    "import { A } from '#source/client/features/lots/lot-filters';",
    "import { B } from '#source/client/features/common/verdict-badge';",
    "import { C } from '#source/client/features/pipeline/pipeline-lanes';",
  ].join('\n');
  expect(designSystemProblems(feature, imports)).toEqual([
    `${feature} imports the pipeline feature; share it through features/common`,
  ]);
  const internal = "import { Surface } from '#source/client/design-system/surface';";
  expect(designSystemProblems(feature, internal)).toEqual([
    `${feature} imports #source/client/design-system/surface, which is internal to the design system; use Panel, Note, Tile, or another named part`,
  ]);
  expect(designSystemProblems(join(client, 'design-system', 'note.tsx'), internal)).toEqual([]);
});

test('keeps the design system free of the app and its text in the typography primitives', () => {
  const imports = [
    "import { copy } from '#source/client/copy';",
    "import { Icon } from '#source/client/design-system/icon';",
    "import { lotPath } from '#source/client/paths';",
    "import { Shell } from '#source/client/features/shell/shell';",
    "import { useState } from 'react';",
  ].join('\n');
  const composite = join(client, 'design-system', 'figure-list.tsx');
  expect(designSystemProblems(composite, imports)).toEqual([
    `${composite} imports #source/client/copy; the design system knows nothing of the app`,
    `${composite} imports #source/client/paths; the design system knows nothing of the app`,
    `${composite} imports #source/client/features/shell/shell; the design system knows nothing of the app`,
  ]);
  expect(
    designSystemProblems(part, 'export const v = <section><h2>x</h2><p>y</p></section>;'),
  ).toEqual([
    `${part} renders a native <section>; compose it from the design-system primitives`,
    `${part} renders a native <h2>; compose it from the design-system primitives`,
    `${part} renders a native <h2>; use the typography primitives`,
    `${part} renders a native <p>; compose it from the design-system primitives`,
    `${part} renders a native <p>; use the typography primitives`,
  ]);
  const primitive = join(client, 'design-system', 'typography.tsx');
  expect(designSystemProblems(primitive, 'export const v = <p>x</p>;')).toEqual([]);
  const field = join(client, 'design-system', 'text-input.tsx');
  expect(designSystemProblems(field, 'export const v = <label>x</label>;')).toEqual([]);
  expect(designSystemProblems(join('/repo', 'source', 'domain', 'lot.ts'), '<p />')).toEqual([]);
  expect(designSystemProblems(join(client, 'main.css'), '<p />')).toEqual([]);
  expect(designSystemProblems(join(client, 'router.tsx'), 'export const v = <div />;')).toEqual([]);
});

test('lets only the primitives render native elements and shrinks the migration list', () => {
  const composite = join(client, 'design-system', 'banner.tsx');
  expect(designSystemProblems(composite, 'export const v = <div><span>x</span></div>;')).toEqual([
    `${composite} renders a native <div>; compose it from the design-system primitives`,
    `${composite} renders a native <span>; compose it from the design-system primitives`,
  ]);
  expect(
    designSystemProblems(composite, 'export const v = <Stack><Text>x</Text></Stack>;'),
  ).toEqual([]);
  const primitive = join(client, 'design-system', 'layout.tsx');
  expect(designSystemProblems(primitive, 'export const v = <div />;')).toEqual([]);
  const migrating = join(client, 'design-system', 'wizard.tsx');
  expect(designSystemProblems(migrating, 'export const v = <div />;')).toEqual([]);
  expect(designSystemProblems(migrating, 'export const v = <Stack />;')).toEqual([
    `${migrating} renders no native element; take it off the composite migration list`,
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
  expect(strayClassProblems(css, markup)).toEqual([
    'CSS class .orphan is not used by the design system',
  ]);
  expect(isClientStylesheet(join(client, 'main.css'))).toBe(true);
  expect(isClientStylesheet(join('/repo', 'archive', 'main.css'))).toBe(false);
  expect(isDesignSystemMarkup(part)).toBe(true);
  expect(isDesignSystemMarkup(join(client, 'index.html'))).toBe(true);
  expect(isDesignSystemMarkup(feature)).toBe(false);
});
