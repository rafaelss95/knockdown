import { sep } from 'node:path';
import { fieldPrimitiveFiles } from '#source/checks/design-system-rules';
import { CLIENT_FOLDER, isTsxFile } from '#source/checks/file-kinds';

const buttonFiles = [
  'button.tsx',
  'chip-button.tsx',
  'search-box.tsx',
  'tabs.tsx',
  'toggle-button.tsx',
] as const;
const FIELD_PATTERN = /<(?:input|select|textarea)\b/u;
const BUTTON_PATTERN = /<button\b/u;

export function nativeControlProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isTsxFile(filePath) || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  if (!isComponentFile(filePath, fieldPrimitiveFiles) && FIELD_PATTERN.test(text)) {
    problems.push(
      `${filePath} uses a native input, select, or textarea instead of the field components`,
    );
  }
  if (!isComponentFile(filePath, buttonFiles) && BUTTON_PATTERN.test(text)) {
    problems.push(`${filePath} uses a native button instead of the button components`);
  }
  return problems;
}

function isComponentFile(filePath: string, names: ReadonlyArray<string>): boolean {
  return names.some((name) => filePath.endsWith(`${CLIENT_FOLDER}design-system${sep}${name}`));
}
