import { basename, extname } from 'node:path';
import ts from 'typescript';

const ASTRO_EXTENSION = '.astro';
const CJS_EXTENSION = '.cjs';
const CSS_EXTENSION = '.css';
const HTML_EXTENSION = '.html';
const JAVA_SCRIPT_EXTENSION = '.js';
const JSON_EXTENSION = '.json';
const MARKDOWN_EXTENSION = '.md';
const MJS_EXTENSION = '.mjs';
const TS_EXTENSION = '.ts';
const TSX_EXTENSION = '.tsx';
const WORKFLOW_YAML_EXTENSION = '.yaml';
const WOFF2_EXTENSION = '.woff2';
export const WORKFLOW_YML_EXTENSION = '.yml';
const SCRIPT_EXTENSIONS = [
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

const SCRIPT_WITH_CJS_EXTENSIONS = [
  CJS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

const MARKUP_EXTENSIONS = [ASTRO_EXTENSION, HTML_EXTENSION] as const;
const STYLE_SOURCE_EXTENSIONS = [ASTRO_EXTENSION, CSS_EXTENSION] as const;
const ABBREVIATION_CHECK_EXTENSIONS = [
  ASTRO_EXTENSION,
  CSS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

const MODULE_IMPORT_EXTENSIONS = [
  ASTRO_EXTENSION,
  CJS_EXTENSION,
  CSS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

const WORKFLOW_EXTENSIONS = [WORKFLOW_YAML_EXTENSION, WORKFLOW_YML_EXTENSION] as const;
const TYPESCRIPT_EXTENSIONS = [TS_EXTENSION, TSX_EXTENSION] as const;
const scriptExtensionSet = new Set<string>(SCRIPT_EXTENSIONS);
const scriptWithCjsExtensionSet = new Set<string>(SCRIPT_WITH_CJS_EXTENSIONS);
const markupExtensionSet = new Set<string>(MARKUP_EXTENSIONS);
const styleSourceExtensionSet = new Set<string>(STYLE_SOURCE_EXTENSIONS);
const abbreviationCheckExtensionSet = new Set<string>(ABBREVIATION_CHECK_EXTENSIONS);
const moduleImportExtensionSet = new Set<string>(MODULE_IMPORT_EXTENSIONS);
const workflowExtensionSet = new Set<string>(WORKFLOW_EXTENSIONS);
const typescriptExtensionSet = new Set<string>(TYPESCRIPT_EXTENSIONS);
const parsedScripts = new Map<string, ts.SourceFile>();

export function hasExtension(filePath: string, extension: string): boolean {
  return extname(filePath) === extension;
}

export function isAstroFile(filePath: string): boolean {
  return hasExtension(filePath, ASTRO_EXTENSION);
}

export function isCssFile(filePath: string): boolean {
  return hasExtension(filePath, CSS_EXTENSION);
}

export function isHtmlFile(filePath: string): boolean {
  return hasExtension(filePath, HTML_EXTENSION);
}

export function isJavaScriptFile(filePath: string): boolean {
  return hasExtension(filePath, JAVA_SCRIPT_EXTENSION);
}

export function isCopyFile(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/');
  return (
    normalized.endsWith('/source/client/copy.ts') || normalized.includes('/source/client/texts/')
  );
}

export function isFontFile(filePath: string): boolean {
  return hasExtension(filePath, WOFF2_EXTENSION);
}

export function isJsonFile(filePath: string): boolean {
  return hasExtension(filePath, JSON_EXTENSION);
}

export function isMarkdownFile(filePath: string): boolean {
  return hasExtension(filePath, MARKDOWN_EXTENSION);
}

export function isMjsFile(filePath: string): boolean {
  return hasExtension(filePath, MJS_EXTENSION);
}

export function isTsxFile(filePath: string): boolean {
  return hasExtension(filePath, TSX_EXTENSION);
}

export function isScriptFile(filePath: string): boolean {
  return scriptExtensionSet.has(extname(filePath));
}

export function isScriptWithCjsFile(filePath: string): boolean {
  return scriptWithCjsExtensionSet.has(extname(filePath));
}

export function isMarkupFile(filePath: string): boolean {
  return markupExtensionSet.has(extname(filePath));
}

export function isStyleSourceFile(filePath: string): boolean {
  return styleSourceExtensionSet.has(extname(filePath));
}

export function isAbbreviationCheckedFile(filePath: string): boolean {
  return abbreviationCheckExtensionSet.has(extname(filePath));
}

export function isModuleImportFile(filePath: string): boolean {
  return moduleImportExtensionSet.has(extname(filePath));
}

export function isWorkflowFile(filePath: string): boolean {
  return workflowExtensionSet.has(extname(filePath));
}

export function isTypeScriptSourceFile(filePath: string): boolean {
  return typescriptExtensionSet.has(extname(filePath));
}

export function isConventionScriptFile(filePath: string): boolean {
  return isScriptFile(filePath);
}

export function isPolarityStyleFile(filePath: string): boolean {
  return isCssFile(filePath) || isAstroFile(filePath) || isHtmlFile(filePath);
}

export function isOxlintConfigFile(filePath: string): boolean {
  return filePath.endsWith('.oxlintrc.json');
}

export function isOxfmtConfigFile(filePath: string): boolean {
  return filePath.endsWith('.oxfmtrc.json');
}

export function isPackageJsonFile(filePath: string): boolean {
  return basename(filePath) === 'package.json';
}

export function isPackageLockJsonFile(filePath: string): boolean {
  return basename(filePath) === 'package-lock.json';
}

export function scriptKindForPath(filePath: string): ts.ScriptKind {
  if (isTsxFile(filePath)) {
    return ts.ScriptKind.TSX;
  }
  return ts.ScriptKind.TS;
}

export function parsedScript(filePath: string, text: string): ts.SourceFile {
  const known = parsedScripts.get(filePath);
  if (known != null && known.text === text) {
    return known;
  }
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(filePath),
  );
  parsedScripts.set(filePath, source);
  return source;
}

export function scriptSource(filePath: string, text: string): ts.SourceFile | null {
  return isScriptFile(filePath) ? parsedScript(filePath, text) : null;
}

export function everyNodeProblems(
  filePath: string,
  text: string,
  inspect: (node: ts.Node, source: ts.SourceFile) => readonly string[],
): readonly string[] {
  const source = scriptSource(filePath, text);
  if (source == null) {
    return [];
  }
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    problems.push(...inspect(node, source));
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}
