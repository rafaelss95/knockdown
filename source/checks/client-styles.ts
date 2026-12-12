import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ENTRY_PATH = join('source', 'client', 'main.css');
const importPattern = /^@import "#source\/(?<path>[^"]+)";$/u;

export function clientStyleEntryPath(): string {
  return ENTRY_PATH;
}

export function clientStyleText(root: string): string {
  const entry = join(root, ENTRY_PATH);
  if (!existsSync(entry)) {
    return '';
  }
  return importedStylePaths(readFileSync(entry, 'utf8'))
    .map((path) => join(root, path))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n');
}

export function styleEntryProblems(
  root: string,
  stylesheets: readonly string[],
): readonly string[] {
  const entry = join(root, ENTRY_PATH);
  if (!existsSync(entry)) {
    return [];
  }
  const text = readFileSync(entry, 'utf8');
  const problems: string[] = [];
  for (const line of text.split('\n')) {
    if (line.length === 0 || importPattern.test(line)) {
      continue;
    }
    problems.push(`${ENTRY_PATH} holds ${line}; it only imports the style sheets, one per line`);
  }
  const imported = importedStylePaths(text);
  const seen = new Set<string>();
  for (const path of imported) {
    if (seen.has(path)) {
      problems.push(`${ENTRY_PATH} imports ${path} twice`);
    }
    seen.add(path);
    if (!existsSync(join(root, path))) {
      problems.push(`${ENTRY_PATH} imports ${path}, which does not exist`);
    }
  }
  for (const stylesheet of stylesheets) {
    const path = relative(root, stylesheet);
    if (path === ENTRY_PATH || seen.has(path)) {
      continue;
    }
    problems.push(`${path} is never imported by ${ENTRY_PATH}, so the app never loads it`);
  }
  return problems;
}

function importedStylePaths(text: string): readonly string[] {
  const paths: string[] = [];
  for (const line of text.split('\n')) {
    const path = importPattern.exec(line)?.groups?.path;
    if (path == null) {
      continue;
    }
    paths.push(join('source', path));
  }
  return paths;
}
