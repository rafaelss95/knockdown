import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { blankLineBetweenMemberProblemsFromSource } from "#source/checks/blank-line-rules.ts";
import { booleanPrefixProblemsFromSource } from "#source/checks/boolean-prefix-rules.ts";
import { isScriptFile, scriptKindForPath } from "#source/checks/file-kinds.ts";
import { polarityScriptProblemsFromSource } from "#source/checks/polarity-rules.ts";
import { timingNamingProblemsFromSource } from "#source/checks/timing-naming-rules.ts";

export const BORDER_RADIUS_CUSTOM_PROPERTY_PREFIX = "--radius-";
const siteStylePath = join("public", "styles", "main.css");
const customPropertyNameWithTokenPattern = /--[a-z0-9-]*token[a-z0-9-]*\s*:/giu;
const customPropertyRadiusNamePattern = /--(?!radius-)[a-z0-9-]*radius[a-z0-9-]*\s*:/giu;

function borderRadiusPrefixMessage(): string {
  return `main.css must prefix border-radius custom properties with ${BORDER_RADIUS_CUSTOM_PROPERTY_PREFIX}`;
}

export function siteStylesheetConventionProblems(root: string): readonly string[] {
  const filePath = join(root, siteStylePath);
  if (!existsSync(filePath)) {
    return [];
  }
  const style = readFileSync(filePath, "utf8");
  if (customPropertyNameWithTokenPattern.test(style)) {
    return ["main.css must not declare custom properties whose names contain 'token'"];
  }
  if (customPropertyRadiusNamePattern.test(style)) {
    return [borderRadiusPrefixMessage()];
  }
  return [];
}

export function scriptConventionProblems(filePath: string, text: string): readonly string[] {
  if (!isScriptFile(filePath)) {
    return [];
  }
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(filePath),
  );
  return [
    ...booleanPrefixProblemsFromSource(source, filePath),
    ...timingNamingProblemsFromSource(source, filePath),
    ...blankLineBetweenMemberProblemsFromSource(filePath, source),
    ...polarityScriptProblemsFromSource(source, filePath),
  ];
}
