import { readFileSync } from "node:fs";
import { listFiles } from "#source/checks/files.ts";

const extensionEndsWithPattern = /\.endsWith\s*\(\s*["'`]\.[^"'`]+["'`]\s*\)/gu;
const scopedPrefixes = ["scripts/", "source/checks/"];

export function fileExtensionProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = filePath.slice(root.length + 1).replaceAll("\\", "/");
    if (!isScopedExtensionFile(relativePath, filePath)) {
      continue;
    }
    const text = readFileSync(filePath, "utf8");
    for (const match of text.matchAll(extensionEndsWithPattern)) {
      const snippet = match[0];
      problems.push(
        `${filePath} uses a raw extension test ${snippet}; use helpers from file-kinds.ts`,
      );
    }
  }
  return problems;
}

function isScopedExtensionFile(relativePath: string, filePath: string): boolean {
  if (filePath.endsWith("file-kinds.ts") || filePath.endsWith("file-extension-rules.ts")) {
    return false;
  }
  return scopedPrefixes.some((prefix) => relativePath.startsWith(prefix));
}
