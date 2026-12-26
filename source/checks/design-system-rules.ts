import { sep } from 'node:path';
import ts from 'typescript';
import { moduleSpecifiers } from '#source/checks/architecture-rules';
import {
  CLIENT_FOLDER,
  isCssFile,
  isTypeScriptSourceFile,
  parsedScript,
} from '#source/checks/file-kinds';

const NATIVE_TAG_PATTERN = /^[a-z]/u;
const IMPORT_PATTERN = /^@import [^;]+;$/gmu;
const DESIGN_SYSTEM_FOLDER = `${CLIENT_FOLDER}design-system${sep}`;
const FEATURES_FOLDER = `${CLIENT_FOLDER}features${sep}`;
const COMMON_FEATURE = 'common';
const INDEX_PAGE = `${CLIENT_FOLDER}index.html`;
const stringLiteralPattern = /'[^'\n]*'|"[^"\n]*"|`[^`]*`/gu;
const classTokenPattern = /[a-z][a-z0-9-]*/gu;
const commentPattern = /\/\*[\s\S]*?\*\//gu;
const declarationPattern = /\{[^{}]*\}/gu;
const classSelectorPattern = /\.([a-z][a-z0-9-]*)/gu;
const FEATURE_IMPORT_PREFIX = '#source/client/features/';
const DESIGN_SYSTEM_IMPORT_PREFIX = '#source/client/design-system/';
const CLIENT_IMPORT_PREFIX = '#source/client/';
const designSystemClientImports = ['#source/client/forms', '#source/client/keys'] as const;
const PROPS_PREFIX = 'props.';
const internalParts = [
  '#source/client/design-system/dialog-frame',
  '#source/client/design-system/surface',
] as const;
const libraryPrefixes = ['@base-ui/', 'motion/'] as const;
const styleAttributes = ['className', 'style'] as const;
const textTags = [
  'a',
  'b',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'i',
  'label',
  'p',
  'small',
  'strong',
  'time',
] as const;
export const fieldPrimitiveFiles = [
  'checkbox-field.tsx',
  'checkbox-group-field.tsx',
  'file-field.tsx',
  'locked-control.tsx',
  'multiple-select-field.tsx',
  'range-slider-field.tsx',
  'search-box.tsx',
  'select-field.tsx',
  'slider-field.tsx',
  'text-area-field.tsx',
  'text-input.tsx',
] as const;
const primitiveFiles = [
  'accordion.tsx',
  'alert-dialog.tsx',
  'announcement.tsx',
  'app-shell.tsx',
  'avatar.tsx',
  'badge.tsx',
  'breadcrumb.tsx',
  'button.tsx',
  'cell-meter.tsx',
  'chip-button.tsx',
  'collapsible.tsx',
  'data-view.tsx',
  'dialog-frame.tsx',
  'dialog.tsx',
  'divider.tsx',
  'empty-state.tsx',
  'fill-mark.tsx',
  'form.tsx',
  'header-grid.tsx',
  'icon.tsx',
  'kanban.tsx',
  'layout.tsx',
  'list-sentinel.tsx',
  'list.tsx',
  'media-card.tsx',
  'menu.tsx',
  'photo-gallery.tsx',
  'pill.tsx',
  'progress-bar.tsx',
  'reveal.tsx',
  'segment-bar.tsx',
  'segmented-control.tsx',
  'select-check.tsx',
  'select.tsx',
  'skeleton.tsx',
  'spinner.tsx',
  'state-page.tsx',
  'stepper.tsx',
  'stretched-checkbox.tsx',
  'stretched-link.tsx',
  'surface.tsx',
  'tabs.tsx',
  'text-link.tsx',
  'thumbnail.tsx',
  'toast-viewport.tsx',
  'toggle-button.tsx',
  'trigger-row.tsx',
  'typography.tsx',
  'vector.tsx',
  'wizard-frame.tsx',
] as const;
const textPrimitiveFiles = [
  'app-shell.tsx',
  'button.tsx',
  'progress-bar.tsx',
  'stretched-link.tsx',
  'text-link.tsx',
  'typography.tsx',
] as const;

export function designSystemProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!filePath.includes(CLIENT_FOLDER) || !isTypeScriptSourceFile(filePath)) {
    return [];
  }
  if (filePath.includes(FEATURES_FOLDER)) {
    return featureProblems(filePath, text);
  }
  if (filePath.includes(DESIGN_SYSTEM_FOLDER)) {
    return partProblems(filePath, text);
  }
  return [];
}

function featureProblems(filePath: string, text: string): ReadonlyArray<string> {
  const source = parsedScript(filePath, text);
  const problems = new Set<string>();
  const ownFeature = featureOf(filePath);
  for (const specifier of moduleSpecifiers(source)) {
    if (libraryPrefixes.some((prefix) => specifier.startsWith(prefix))) {
      problems.add(`${filePath} imports ${specifier}; wrap it in a design-system component`);
    }
    if (internalParts.some((part) => part === specifier)) {
      problems.add(
        `${filePath} imports ${specifier}, which is internal to the design system; use Panel, Note, Tile, or another named part`,
      );
    }
    if (!specifier.startsWith(FEATURE_IMPORT_PREFIX)) {
      continue;
    }
    const [imported = ''] = specifier.slice(FEATURE_IMPORT_PREFIX.length).split('/');
    if (imported !== ownFeature && imported !== COMMON_FEATURE) {
      problems.add(`${filePath} imports the ${imported} feature; share it through features/common`);
    }
  }
  visitJsx(source, (name, attributes) => {
    if (isNativeTag(name)) {
      problems.add(`${filePath} renders a native <${name}>; compose design-system components`);
    }
    for (const attribute of attributes) {
      if (!styleAttributes.some((style) => style === attribute)) {
        continue;
      }
      problems.add(`${filePath} passes ${attribute}; use design-system props instead`);
    }
  });
  return [...problems];
}

function partProblems(filePath: string, text: string): ReadonlyArray<string> {
  const source = parsedScript(filePath, text);
  const problems = new Set<string>();
  for (const specifier of moduleSpecifiers(source)) {
    if (!specifier.startsWith(CLIENT_IMPORT_PREFIX)) {
      continue;
    }
    if (specifier.startsWith(DESIGN_SYSTEM_IMPORT_PREFIX)) {
      continue;
    }
    if (designSystemClientImports.some((allowed) => allowed === specifier)) {
      continue;
    }
    problems.add(`${filePath} imports ${specifier}; the design system knows nothing of the app`);
  }
  const isField = fieldPrimitiveFiles.some((name) =>
    filePath.endsWith(`${DESIGN_SYSTEM_FOLDER}${name}`),
  );
  const isTextPrimitive =
    isField || textPrimitiveFiles.some((name) => filePath.endsWith(`${sep}${name}`));
  const isPrimitive =
    isField || primitiveFiles.some((name) => filePath.endsWith(`${DESIGN_SYSTEM_FOLDER}${name}`));
  visitJsx(source, (name) => {
    if (!isNativeTag(name)) {
      return;
    }
    if (!isPrimitive) {
      problems.add(
        `${filePath} renders a native <${name}>; compose it from the design-system primitives`,
      );
    }
    if (!isTextPrimitive && textTags.some((tag) => tag === name)) {
      problems.add(`${filePath} renders a native <${name}>; use the typography primitives`);
    }
  });
  return [...problems];
}

function isNativeTag(name: string): boolean {
  return NATIVE_TAG_PATTERN.test(name) && !name.startsWith(PROPS_PREFIX);
}

export function isClientStylesheet(filePath: string): boolean {
  return filePath.includes(CLIENT_FOLDER) && isCssFile(filePath);
}

export function isDesignSystemMarkup(filePath: string): boolean {
  return filePath.includes(DESIGN_SYSTEM_FOLDER) || filePath.endsWith(INDEX_PAGE);
}

export function strayClassProblems(css: string, markup: string): ReadonlyArray<string> {
  const used = new Set<string>();
  for (const literal of markup.match(stringLiteralPattern) ?? []) {
    for (const token of literal.match(classTokenPattern) ?? []) {
      used.add(token);
    }
  }
  const defined = new Set<string>();
  const selectors = css
    .replaceAll(commentPattern, '')
    .replaceAll(IMPORT_PATTERN, '')
    .replaceAll(declarationPattern, '{}');
  for (const match of selectors.matchAll(classSelectorPattern)) {
    const [, name = ''] = match;
    defined.add(name);
  }
  return [...defined]
    .filter((name) => !used.has(name))
    .toSorted((one, other) => one.localeCompare(other))
    .map((name) => `CSS class .${name} is not used by the design system`);
}

function featureOf(filePath: string): string {
  const [feature = ''] = filePath
    .slice(filePath.indexOf(FEATURES_FOLDER) + FEATURES_FOLDER.length)
    .split(sep);
  return feature;
}

function visitJsx(source: ts.SourceFile, onElement: JsxVisitor): void {
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attributes: string[] = [];
      for (const attribute of node.attributes.properties) {
        if (!ts.isJsxAttribute(attribute)) {
          continue;
        }
        attributes.push(attribute.name.getText(source));
      }
      onElement(node.tagName.getText(source), attributes);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

type JsxVisitor = (name: string, attributes: ReadonlyArray<string>) => void;
