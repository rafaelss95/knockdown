import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { memberNamed } from '#source/checks/enum-member';
import { isTypeScriptSourceFile, scriptKindForPath } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';
import { formatList } from '#source/checks/format-list';

enum Layer {
  ADAPTERS = 'adapters',
  APPLICATION = 'application',
  CHECKS = 'checks',
  CLIENT = 'client',
  CONTRACT = 'contract',
  DOMAIN = 'domain',
  INFRASTRUCTURE = 'infrastructure',
}

const SOURCE_FOLDER_NAME = 'source';
const SOURCE_IMPORT_PREFIX = '#source/';
const BUILTIN_IMPORT_PREFIX = 'node:';
const allowedLayersByLayer: LayerRules = {
  [Layer.ADAPTERS]: [Layer.ADAPTERS, Layer.APPLICATION, Layer.CONTRACT, Layer.DOMAIN],
  [Layer.APPLICATION]: [Layer.APPLICATION, Layer.DOMAIN],
  [Layer.CHECKS]: [Layer.CHECKS],
  [Layer.CLIENT]: [Layer.CLIENT, Layer.CONTRACT, Layer.DOMAIN],
  [Layer.CONTRACT]: [Layer.APPLICATION, Layer.CONTRACT, Layer.DOMAIN],
  [Layer.DOMAIN]: [Layer.DOMAIN],
  [Layer.INFRASTRUCTURE]: [Layer.ADAPTERS, Layer.APPLICATION, Layer.DOMAIN, Layer.INFRASTRUCTURE],
};
const allowedPackagesByLayer: PackageRules = {
  [Layer.ADAPTERS]: [],
  [Layer.APPLICATION]: ['valibot'],
  [Layer.CHECKS]: [],
  [Layer.CLIENT]: [
    '@base-ui/react/accordion',
    '@base-ui/react/alert-dialog',
    '@base-ui/react/autocomplete',
    '@base-ui/react/checkbox',
    '@base-ui/react/collapsible',
    '@base-ui/react/dialog',
    '@base-ui/react/drawer',
    '@base-ui/react/field',
    '@base-ui/react/input',
    '@base-ui/react/menu',
    '@base-ui/react/popover',
    '@base-ui/react/radio',
    '@base-ui/react/radio-group',
    '@base-ui/react/select',
    '@base-ui/react/slider',
    '@base-ui/react/tabs',
    '@base-ui/react/toast',
    '@base-ui/react/tooltip',
    'motion/react',
    'react',
    'react-dom/client',
    'react-router',
  ],
  [Layer.CONTRACT]: ['valibot'],
  [Layer.DOMAIN]: ['valibot'],
  [Layer.INFRASTRUCTURE]: [],
};

export function architectureProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = filePath.slice(root.length + 1).replaceAll('\\', '/');
    const [folderName, layerName] = relativePath.split('/');
    if (folderName !== SOURCE_FOLDER_NAME || !isTypeScriptSourceFile(filePath)) {
      continue;
    }
    const layer = layerFromName(layerName ?? '');
    if (layer == null) {
      problems.push(
        `${relativePath} must live in one of the ${formatList(Object.values(Layer))} layers`,
      );
      continue;
    }
    problems.push(...importProblems(relativePath, layer, readFileSync(filePath, 'utf8')));
  }
  return problems;
}

function importProblems(relativePath: string, layer: Layer, text: string): readonly string[] {
  const source = ts.createSourceFile(
    relativePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(relativePath),
  );
  const problems: string[] = [];
  for (const specifier of moduleSpecifiers(source)) {
    const problem = specifierProblem(relativePath, layer, specifier);
    if (problem.length > 0) {
      problems.push(problem);
    }
  }
  return problems;
}

function layerFromName(name: string): Layer | null {
  return memberNamed(Object.values(Layer), name);
}

function specifierProblem(relativePath: string, layer: Layer, specifier: string): string {
  if (specifier.startsWith(SOURCE_IMPORT_PREFIX)) {
    const target = layerFromName(specifier.split('/')[1] ?? '');
    const allowedLayers = allowedLayersByLayer[layer];
    if (target != null && allowedLayers.includes(target)) {
      return '';
    }
    return `${relativePath} imports ${specifier}, but the ${layer} layer may only depend on ${formatList(allowedLayers)}`;
  }
  if (layer === Layer.CHECKS || allowedPackagesByLayer[layer].includes(specifier)) {
    return '';
  }
  if (specifier.startsWith(BUILTIN_IMPORT_PREFIX)) {
    return `${relativePath} imports ${specifier}, but only the checks layer may use Node built-ins`;
  }
  if (allowedPackagesByLayer[layer].length > 0) {
    return `${relativePath} imports ${specifier}, but the ${layer} layer may only use ${formatList(allowedPackagesByLayer[layer])}`;
  }
  return `${relativePath} imports ${specifier}, but only the checks layer may use packages or other import roots`;
}

function moduleSpecifiers(source: ts.SourceFile): readonly string[] {
  const specifiers: string[] = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) {
      continue;
    }
    const specifier = statement.moduleSpecifier;
    if (specifier != null && ts.isStringLiteral(specifier)) {
      specifiers.push(specifier.text);
    }
  }
  return specifiers;
}

type LayerRules = Readonly<Record<Layer, readonly Layer[]>>;

type PackageRules = Readonly<Record<Layer, readonly string[]>>;
