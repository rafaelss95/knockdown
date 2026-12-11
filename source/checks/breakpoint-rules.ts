import { join, sep } from 'node:path';
import { isCssFile, isTypeScriptSourceFile } from '#source/checks/file-kinds';

const customMediaDefinitions = [
  '@custom-media --small-screen (max-width: 45rem);',
  '@custom-media --medium-screen (max-width: 79.9375rem);',
  '@custom-media --large-screen (min-width: 80rem);',
] as const;
const devicePattern = /celular|desktop|laptop|mobile|phone|tablet/giu;
const codeFolders = [`${sep}source${sep}`, `${sep}tests${sep}`] as const;
const ruleFolders = [`${sep}source${sep}checks${sep}`, `${sep}tests${sep}checks${sep}`] as const;
const forbiddenRawMedia = [
  ['@media (max-width: 45rem)', '--small-screen'],
  ['@media (max-width: 79.9375rem)', '--medium-screen'],
  ['@media (min-width: 80rem)', '--large-screen'],
] as const;

export function deviceWordProblems(filePath: string, text: string): readonly string[] {
  const isCode = isCssFile(filePath) || isTypeScriptSourceFile(filePath);
  const isInCodeFolder = codeFolders.some((folder) => filePath.includes(folder));
  const isRuleFile = ruleFolders.some((folder) => filePath.includes(folder));
  if (!isCode || !isInCodeFolder || isRuleFile) {
    return [];
  }
  const words = new Set([...text.matchAll(devicePattern)].map(([word]) => word.toLowerCase()));
  return [...words].map(
    (word) =>
      `${filePath} says ${word}; name layouts after the screen width, as in small screen, not after a device`,
  );
}

export function breakpointProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.endsWith(join('source', 'client', 'main.css'))) {
    return [];
  }
  const problems: string[] = [];
  for (const definition of customMediaDefinitions) {
    if (!text.includes(definition)) {
      problems.push(`${filePath} must define ${definition}`);
    }
  }
  for (const [raw, name] of forbiddenRawMedia) {
    if (text.includes(raw)) {
      problems.push(`${filePath} must use @media (${name}) instead of ${raw}`);
    }
  }
  return problems;
}
