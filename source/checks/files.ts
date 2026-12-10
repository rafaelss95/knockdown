import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const skippedDirectoryNames = new Set([
  ".astro",
  ".git",
  ".wrangler",
  "artifacts",
  "coverage",
  "dist",
  "node_modules",
  "telas-antigas",
]);

function collectRelativePaths(root: string, prefix: string): readonly string[] {
  const collected: string[] = [];
  for (const entry of readdirSync(join(root, prefix), { encoding: "utf8", withFileTypes: true })) {
    const relativePath = prefix.length > 0 ? join(prefix, entry.name) : entry.name;
    if (entry.isDirectory()) {
      if (!skippedDirectoryNames.has(entry.name)) {
        collected.push(...collectRelativePaths(root, relativePath));
      }
      continue;
    }
    collected.push(relativePath);
  }
  return collected;
}

export function listFiles(root: string): readonly string[] {
  const found: string[] = [];
  for (const relativePath of collectRelativePaths(root, "")) {
    const parts = relativePath.split(/[/\\]/u);
    if (parts.some((part) => skippedDirectoryNames.has(part))) {
      continue;
    }
    const fullPath = join(root, relativePath);
    if (!statSync(fullPath).isFile()) {
      continue;
    }
    found.push(fullPath);
  }
  found.sort((left, right) => (left < right ? -1 : 1));
  return found;
}
