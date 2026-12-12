import ts from 'typescript';
import { blankLineBetweenMemberProblemsFromSource } from '#source/checks/blank-line-rules';
import { booleanPrefixProblemsFromSource } from '#source/checks/boolean-prefix-rules';
import { clientStyleText } from '#source/checks/client-styles';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds';
import { polarityScriptProblemsFromSource } from '#source/checks/polarity-rules';
import { timingNamingProblemsFromSource } from '#source/checks/timing-naming-rules';

const BORDER_RADIUS_CUSTOM_PROPERTY_PREFIX = '--radius-';
const customPropertyNameWithTokenPattern = /--[a-z0-9-]*token[a-z0-9-]*\s*:/giu;
const customPropertyRadiusNamePattern = /--(?!radius-)[a-z0-9-]*radius[a-z0-9-]*\s*:/giu;

function borderRadiusPrefixMessage(): string {
  return `The style sheets must prefix border-radius custom properties with ${BORDER_RADIUS_CUSTOM_PROPERTY_PREFIX}`;
}

export function siteStylesheetConventionProblems(root: string): readonly string[] {
  const style = clientStyleText(root);
  if (customPropertyNameWithTokenPattern.test(style)) {
    return ["The style sheets must not declare custom properties whose names contain 'token'"];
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
