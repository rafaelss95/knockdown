import { readFileSync } from 'node:fs';
import { clientStyleText } from '#source/checks/client-styles';
import { isCssFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

type StyleSource = { filePath: string; text: string };

const declarationPattern = /(--[a-z0-9-]+)\s*:/giu;
const usagePattern = /var\(\s*(--[a-z0-9-]+)/giu;
const namedAfterTokenPattern = /--[a-z0-9-]*token[a-z0-9-]*\s*:/iu;
const radiusWithoutPrefixPattern = /--(?!radius-)[a-z0-9-]*radius[a-z0-9-]*\s*:/iu;

export function cssVariableProblems(root: string): ReadonlyArray<string> {
  const sources = styleSources(root);
  const declared = new Set<string>();
  for (const source of sources) {
    for (const match of source.text.matchAll(declarationPattern)) {
      declared.add((match[1] ?? '').toLowerCase());
    }
  }
  const problems: string[] = [];
  for (const source of sources) {
    for (const match of source.text.matchAll(usagePattern)) {
      const name = (match[1] ?? '').toLowerCase();
      if (declared.has(name)) {
        continue;
      }
      const line = source.text.slice(0, match.index ?? 0).split('\n').length;
      problems.push(
        `${source.filePath}:${String(line)} uses undefined CSS custom property ${name}`,
      );
    }
  }
  return problems;
}

export function customPropertyNameProblems(root: string): ReadonlyArray<string> {
  const style = clientStyleText(root);
  if (namedAfterTokenPattern.test(style)) {
    return ["The style sheets must not declare custom properties whose names contain 'token'"];
  }
  if (radiusWithoutPrefixPattern.test(style)) {
    return ['The style sheets must prefix border-radius custom properties with --radius-'];
  }
  return [];
}

function styleSources(root: string): ReadonlyArray<StyleSource> {
  const sources: StyleSource[] = [];
  for (const filePath of listFiles(root)) {
    const text = readFileSync(filePath, 'utf8');
    if (isCssFile(filePath)) {
      sources.push({ filePath, text });
    }
  }
  return sources;
}
