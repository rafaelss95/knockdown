import { sep } from 'node:path';

const CLIENT_STYLESHEET_FOLDER = `${sep}source${sep}client${sep}`;
const STYLESHEET_EXTENSION = '.css';
const fontSizePattern = /font-size:\s*([^;}]+)[;}]/gu;
const scaleValuePattern = /^(?:inherit|var\(--font-size-[a-z]+\))$/u;
const scaleDefinitionPattern = /--font-size-[a-z]+:\s*[^;]+;/gu;

export function typeScaleProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.includes(CLIENT_STYLESHEET_FOLDER) || !filePath.endsWith(STYLESHEET_EXTENSION)) {
    return [];
  }
  const problems = new Set<string>();
  for (const match of text.replaceAll(scaleDefinitionPattern, '').matchAll(fontSizePattern)) {
    const [, value = ''] = match;
    if (!scaleValuePattern.test(value.trim())) {
      problems.add(`${filePath} sets font-size ${value.trim()} outside the type scale`);
    }
  }
  return [...problems];
}
