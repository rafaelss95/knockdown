import { basename, extname } from "node:path";
import ts from "typescript";

export enum FileKind {
  ASTRO = "astro",
  CJS = "cjs",
  CSS = "css",
  HTML = "html",
  JAVA_SCRIPT = "javascript",
  JSON = "json",
  MARKDOWN = "markdown",
  MJS = "mjs",
  TSX = "tsx",
  TYPE_SCRIPT = "typescript",
  WORKFLOW = "workflow",
}

export const ASTRO_EXTENSION = ".astro";
export const CJS_EXTENSION = ".cjs";
export const CSS_EXTENSION = ".css";
export const HTML_EXTENSION = ".html";
export const JAVA_SCRIPT_EXTENSION = ".js";
export const JSON_EXTENSION = ".json";
export const SVG_EXTENSION = ".svg";
export const MARKDOWN_EXTENSION = ".md";
export const MJS_EXTENSION = ".mjs";
export const TS_EXTENSION = ".ts";
export const TSX_EXTENSION = ".tsx";
export const WORKFLOW_YAML_EXTENSION = ".yaml";
export const WORKFLOW_YML_EXTENSION = ".yml";
export const SCRIPT_EXTENSIONS = [
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

export const SCRIPT_WITH_CJS_EXTENSIONS = [
  CJS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

export const MARKUP_EXTENSIONS = [ASTRO_EXTENSION, HTML_EXTENSION] as const;
export const STYLE_SOURCE_EXTENSIONS = [ASTRO_EXTENSION, CSS_EXTENSION] as const;
export const ABBREVIATION_CHECK_EXTENSIONS = [
  ASTRO_EXTENSION,
  CSS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  TS_EXTENSION,
] as const;

export const MODULE_IMPORT_EXTENSIONS = [
  ASTRO_EXTENSION,
  CJS_EXTENSION,
  CSS_EXTENSION,
  JAVA_SCRIPT_EXTENSION,
  MJS_EXTENSION,
  TS_EXTENSION,
  TSX_EXTENSION,
] as const;

export const WORKFLOW_EXTENSIONS = [WORKFLOW_YAML_EXTENSION, WORKFLOW_YML_EXTENSION] as const;
export const TYPESCRIPT_EXTENSIONS = [TS_EXTENSION, TSX_EXTENSION] as const;
const scriptExtensionSet = new Set<string>(SCRIPT_EXTENSIONS);
const scriptWithCjsExtensionSet = new Set<string>(SCRIPT_WITH_CJS_EXTENSIONS);
const markupExtensionSet = new Set<string>(MARKUP_EXTENSIONS);
const styleSourceExtensionSet = new Set<string>(STYLE_SOURCE_EXTENSIONS);
const abbreviationCheckExtensionSet = new Set<string>(ABBREVIATION_CHECK_EXTENSIONS);
const moduleImportExtensionSet = new Set<string>(MODULE_IMPORT_EXTENSIONS);
const workflowExtensionSet = new Set<string>(WORKFLOW_EXTENSIONS);
const typescriptExtensionSet = new Set<string>(TYPESCRIPT_EXTENSIONS);

export function fileExtension(filePath: string): string {
  return extname(filePath);
}

export function hasExtension(filePath: string, extension: string): boolean {
  return extname(filePath) === extension;
}

export function hasAnyExtension(filePath: string, extensions: readonly string[]): boolean {
  return extensions.includes(extname(filePath));
}

export function isAstroFile(filePath: string): boolean {
  return hasExtension(filePath, ASTRO_EXTENSION);
}

export function isCjsFile(filePath: string): boolean {
  return hasExtension(filePath, CJS_EXTENSION);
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

export function isJsonFile(filePath: string): boolean {
  return hasExtension(filePath, JSON_EXTENSION);
}

export function isSvgFile(filePath: string): boolean {
  return hasExtension(filePath, SVG_EXTENSION);
}

export function isMarkdownFile(filePath: string): boolean {
  return hasExtension(filePath, MARKDOWN_EXTENSION);
}

export function isMjsFile(filePath: string): boolean {
  return hasExtension(filePath, MJS_EXTENSION);
}

export function isTsFile(filePath: string): boolean {
  return hasExtension(filePath, TS_EXTENSION);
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
  return filePath.endsWith(".oxlintrc.json");
}

export function isOxfmtConfigFile(filePath: string): boolean {
  return filePath.endsWith(".oxfmtrc.json");
}

export function isPackageJsonFile(filePath: string): boolean {
  return basename(filePath) === "package.json";
}

export function isPackageLockJsonFile(filePath: string): boolean {
  return basename(filePath) === "package-lock.json";
}

export function scriptKindForPath(filePath: string): ts.ScriptKind {
  if (isTsxFile(filePath)) {
    return ts.ScriptKind.TSX;
  }
  return ts.ScriptKind.TS;
}
