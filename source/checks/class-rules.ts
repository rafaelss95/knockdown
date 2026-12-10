import { isCssFile, isMarkupFile, isScriptFile } from '#source/checks/file-kinds.ts';

const stateCall = /classList\.(?:add|remove|toggle|contains)\(\s*["'`](?:is|has)-[a-z0-9-]+/u;
const stateSelector = /\.(?:is|has)-[a-z0-9-]+/u;
const stateToken = /^(?:is|has)-[a-z0-9-]+$/u;

export function classProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  if (isMarkupFile(filePath) || isScriptFile(filePath)) {
    for (const match of text.matchAll(/\bclass(?:Name)?="([^"]*)"/gu)) {
      const tokens = (match[1] ?? '')
        .trim()
        .split(/\s+/u)
        .filter((token) => token.length > 0);
      if (tokens.some((token) => stateToken.test(token))) {
        problems.push(`${filePath} uses a state class`);
      }
    }
  }
  if (isScriptFile(filePath) && stateCall.test(text)) {
    problems.push(`${filePath} uses a state class`);
  }
  if (isCssFile(filePath) && stateSelector.test(text)) {
    problems.push(`${filePath} uses a state class`);
  }
  return problems;
}
