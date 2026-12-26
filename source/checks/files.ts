import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const skippedNames = new Set([
  '.git',
  '.vitest',
  '.wrangler',
  'artifacts',
  'coverage',
  'dist',
  'node_modules',
]);

function collectRelativePaths(root: string, prefix: string): ReadonlyArray<string> {
  const collected: string[] = [];
  for (const entry of readdirSync(join(root, prefix), { encoding: 'utf8', withFileTypes: true })) {
    if (skippedNames.has(entry.name)) {
      continue;
    }
    const relativePath = prefix.length > 0 ? join(prefix, entry.name) : entry.name;
    if (entry.isDirectory()) {
      collected.push(...collectRelativePaths(root, relativePath));
      continue;
    }
    collected.push(relativePath);
  }
  return collected;
}

export function listFiles(root: string): ReadonlyArray<string> {
  const found: string[] = [];
  for (const relativePath of collectRelativePaths(root, '')) {
    const fullPath = join(root, relativePath);
    if (!statSync(fullPath).isFile()) {
      continue;
    }
    found.push(fullPath);
  }
  found.sort((left, right) => (left < right ? -1 : 1));
  return found;
}

export function relativePathOf(root: string, filePath: string): string {
  return relative(root, filePath).replaceAll('\\', '/');
}
