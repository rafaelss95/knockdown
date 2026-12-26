import { sep } from 'node:path';
import { isCssFile, isTypeScriptSourceFile } from '#source/checks/file-kinds';

const DEVICE_PATTERN = /celular|desktop|laptop|mobile|phone|tablet/giu;
const codeFolders = [`${sep}source${sep}`, `${sep}tests${sep}`] as const;
const ruleFolders = [`${sep}source${sep}checks${sep}`, `${sep}tests${sep}checks${sep}`] as const;

export function deviceWordProblems(filePath: string, text: string): ReadonlyArray<string> {
  const isCode = isCssFile(filePath) || isTypeScriptSourceFile(filePath);
  const isInCodeFolder = codeFolders.some((folder) => filePath.includes(folder));
  const isRuleFile = ruleFolders.some((folder) => filePath.includes(folder));
  if (!isCode || !isInCodeFolder || isRuleFile) {
    return [];
  }
  const words = new Set([...text.matchAll(DEVICE_PATTERN)].map(([word]) => word.toLowerCase()));
  return [...words].map(
    (word) =>
      `${filePath} says ${word}; name layouts after the screen width, as in small screen, not after a device`,
  );
}
