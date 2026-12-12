import { join } from 'node:path';
import { isCssFile } from '#source/checks/file-kinds';

const BASE_SHEET = join('source', 'client', 'styles', 'base.css');
const CLIENT_FOLDER = join('source', 'client');
const elementPattern = /(?:^|[\s>+~(,])(?<element>[a-z][a-z\d]*)(?=$|[\s>+~.:[#),])/u;
const valueColonPattern = /^\s*[a-z-]+\s*:[^;]*\b[a-z-]+:\s/u;

export function elementSelectorProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath) || !filePath.includes(CLIENT_FOLDER) || filePath.endsWith(BASE_SHEET)) {
    return [];
  }
  const problems: string[] = [];
  for (const selector of ruleSelectors(text)) {
    const element = elementPattern.exec(stripBrackets(selector))?.groups?.element;
    if (element == null) {
      continue;
    }
    problems.push(
      `${filePath} selects the element ${element} in ${selector}; give the part a class, since element selectors live only in ${BASE_SHEET}`,
    );
  }
  return problems;
}

export function declarationValueProblems(filePath: string, text: string): readonly string[] {
  if (!isCssFile(filePath)) {
    return [];
  }
  const problems: string[] = [];
  for (const declaration of text.replaceAll(/\/\*[\s\S]*?\*\//gu, '').split(/[;{}]/u)) {
    if (!valueColonPattern.test(declaration) || /url\(|["']/u.test(declaration)) {
      continue;
    }
    problems.push(
      `${filePath} has a colon inside the value of ${declaration.trim()}; the browser drops it`,
    );
  }
  return problems;
}

function ruleSelectors(text: string): readonly string[] {
  const selectors: string[] = [];
  const stack: string[] = [];
  let prelude = '';
  for (const character of text.replaceAll(/\/\*[\s\S]*?\*\//gu, '')) {
    switch (character) {
      case ';':
        prelude = '';
        break;
      case '{': {
        const header = prelude.trim();
        stack.push(header);
        const isInsideKeyframes = stack.some((entry) => entry.startsWith('@keyframes'));
        if (!header.startsWith('@') && !isInsideKeyframes) {
          selectors.push(...header.split(',').map((part) => part.trim()));
        }
        prelude = '';
        break;
      }
      case '}':
        stack.pop();
        prelude = '';
        break;
      default:
        prelude += character;
    }
  }
  return selectors;
}

function stripBrackets(selector: string): string {
  return selector.replaceAll(/\[[^\]]*\]/gu, '[]').replaceAll(/"[^"]*"/gu, '""');
}
