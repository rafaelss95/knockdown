import { extname, sep } from 'node:path';

const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const COMPONENT_EXTENSION = '.tsx';
const fieldFiles = [
  'checkbox-field.tsx',
  'checkbox-group-field.tsx',
  'file-field.tsx',
  'multiple-select-field.tsx',
  'range-slider-field.tsx',
  'search-box.tsx',
  'select-field.tsx',
  'select.tsx',
  'slider-field.tsx',
  'text-area-field.tsx',
  'text-input.tsx',
] as const;
const buttonFiles = [
  'button.tsx',
  'search-box.tsx',
  'segmented-control.tsx',
  'tabs.tsx',
  'view-toggle.tsx',
] as const;
const fieldPattern = /<(?:input|select|textarea)\b/u;
const buttonPattern = /<button\b/u;

export function nativeControlProblems(filePath: string, text: string): readonly string[] {
  if (extname(filePath) !== COMPONENT_EXTENSION || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  const isFieldFile = isComponentFile(filePath, fieldFiles);
  if (!isFieldFile && fieldPattern.test(text)) {
    problems.push(
      `${filePath} uses a native input, select, or textarea instead of the field components`,
    );
  }
  if (!isComponentFile(filePath, buttonFiles) && buttonPattern.test(text)) {
    problems.push(`${filePath} uses a native button instead of the button components`);
  }
  return problems;
}

function isComponentFile(filePath: string, names: readonly string[]): boolean {
  return names.some((name) => filePath.endsWith(`${sep}client${sep}design-system${sep}${name}`));
}
