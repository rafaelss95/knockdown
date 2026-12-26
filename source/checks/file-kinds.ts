import { extname, sep } from 'node:path';
import ts from 'typescript';

export const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const parsedScripts = new Map<string, ts.SourceFile>();
const scriptExtensions = new Set<string>(['.js', '.mjs', '.ts', '.tsx']);
const typeScriptExtensions = new Set<string>(['.ts', '.tsx']);

export function isCopyFile(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/');
  return (
    normalized.endsWith('/source/client/copy.ts') || normalized.includes('/source/client/texts/')
  );
}

export function isCssFile(filePath: string): boolean {
  return extname(filePath) === '.css';
}

export function isFontFile(filePath: string): boolean {
  return extname(filePath) === '.woff2';
}

export function isJavaScriptFile(filePath: string): boolean {
  return extname(filePath) === '.js';
}

export function isScriptFile(filePath: string): boolean {
  return scriptExtensions.has(extname(filePath));
}

export function isTsxFile(filePath: string): boolean {
  return extname(filePath) === '.tsx';
}

export function isTypeScriptSourceFile(filePath: string): boolean {
  return typeScriptExtensions.has(extname(filePath));
}

export function parsedScript(filePath: string, text: string): ts.SourceFile {
  const known = parsedScripts.get(filePath);
  if (known != null && known.text === text) {
    return known;
  }
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    isTsxFile(filePath) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  parsedScripts.set(filePath, source);
  return source;
}
