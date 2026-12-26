import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { isClientStylesheet } from '#source/checks/design-system-rules';
import { isCssFile, isTsxFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

const ENTRY_PATH = join('source', 'client', 'main.css');
const GLOBAL_FOLDER = join('source', 'client', 'styles');
const COMPONENT_FOLDER = join('source', 'client', 'design-system');
const IMPORT_PATTERN = /^@import '#source\/(?<path>[^']+)';$/u;
const SCRIPT_IMPORT_PATTERN = /^import '#source\/(?<path>[^']+\.css)';$/gmu;

export function clientStyleText(root: string): string {
  const entry = join(root, ENTRY_PATH);
  const entryText = existsSync(entry) ? readFileSync(entry, 'utf8') : '';
  const globalSheets = importedStylePaths(entryText).map((path) => join(root, path));
  const componentSheets = listFiles(root).filter(
    (path) => isCssFile(path) && relative(root, dirname(path)) === COMPONENT_FOLDER,
  );
  return [globalSheets, componentSheets]
    .flat()
    .flatMap((path) => (existsSync(path) ? [readFileSync(path, 'utf8')] : []))
    .join('\n');
}

export function styleEntryProblems(root: string): ReadonlyArray<string> {
  const entry = join(root, ENTRY_PATH);
  if (!existsSync(entry)) {
    return [];
  }
  const text = readFileSync(entry, 'utf8');
  const imported = importedStylePaths(text);
  return [
    entryLineProblems(text),
    imported.flatMap((path, index) => {
      const isRepeated = imported.indexOf(path) < index;
      return importedPathProblems(root, path, isRepeated);
    }),
    unloadedStyles(root, new Set(imported)),
  ].flat();
}

function entryLineProblems(text: string): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const line of text.split('\n')) {
    if (line.length === 0 || IMPORT_PATTERN.test(line)) {
      continue;
    }
    problems.push(`${ENTRY_PATH} holds ${line}; it only imports the global style sheets`);
  }
  return problems;
}

function importedPathProblems(
  root: string,
  path: string,
  isRepeated: boolean,
): ReadonlyArray<string> {
  const problems: string[] = [];
  if (isRepeated) {
    problems.push(`${ENTRY_PATH} imports ${path} twice`);
  }
  if (!existsSync(join(root, path))) {
    problems.push(`${ENTRY_PATH} imports ${path}, which does not exist`);
  }
  if (dirname(path) !== GLOBAL_FOLDER) {
    problems.push(`${ENTRY_PATH} imports ${path}; a component imports its own sheet`);
  }
  return problems;
}

function unloadedStyles(root: string, imported: ReadonlySet<string>): ReadonlyArray<string> {
  const loaded = new Set([[ENTRY_PATH], [...imported], scriptStyleImports(root)].flat());
  const problems: string[] = [];
  for (const stylesheet of listFiles(root).filter((filePath) => isClientStylesheet(filePath))) {
    const path = relative(root, stylesheet);
    if (loaded.has(path)) {
      continue;
    }
    const owner = dirname(path) === GLOBAL_FOLDER ? ENTRY_PATH : 'a component';
    problems.push(`${path} is never imported by ${owner}, so the app never loads it`);
  }
  return problems;
}

function importedStylePaths(text: string): ReadonlyArray<string> {
  const paths: string[] = [];
  for (const line of text.split('\n')) {
    const path = IMPORT_PATTERN.exec(line)?.groups?.path;
    if (path == null) {
      continue;
    }
    paths.push(join('source', path));
  }
  return paths;
}

function scriptStyleImports(root: string): ReadonlyArray<string> {
  const paths: string[] = [];
  for (const file of listFiles(root)) {
    if (!isTsxFile(file)) {
      continue;
    }
    for (const match of readFileSync(file, 'utf8').matchAll(SCRIPT_IMPORT_PATTERN)) {
      paths.push(join('source', match.groups?.path ?? ''));
    }
  }
  return paths;
}
