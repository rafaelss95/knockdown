import { readFileSync } from "node:fs";
import { isCssFile } from "#source/checks/file-kinds.ts";
import { listFiles } from "#source/checks/files.ts";

type StyleSource = {
  filePath: string;
  text: string;
};

const declarationPattern = /(--[a-z0-9-]+)\s*:/giu;
const usagePattern = /var\(\s*(--[a-z0-9-]+)/giu;
const runtimePropertyPattern = /setProperty\(\s*["'](--[a-z0-9-]+)/giu;
const externalPropertyNames = new Set<string>([]);

export function cssVariableProblems(root: string): readonly string[] {
  const sources = styleSources(root);
  const declared = new Set<string>();
  for (const source of sources) {
    for (const match of source.text.matchAll(declarationPattern)) {
      declared.add((match[1] ?? "").toLowerCase());
    }
  }
  for (const filePath of listFiles(root)) {
    const text = readFileSync(filePath, "utf8");
    for (const match of text.matchAll(runtimePropertyPattern)) {
      declared.add((match[1] ?? "").toLowerCase());
    }
  }
  const problems: string[] = [];
  for (const source of sources) {
    for (const match of source.text.matchAll(usagePattern)) {
      const name = (match[1] ?? "").toLowerCase();
      if (declared.has(name) || externalPropertyNames.has(name)) {
        continue;
      }
      const line = source.text.slice(0, match.index ?? 0).split("\n").length;
      problems.push(
        `${source.filePath}:${String(line)} uses undefined CSS custom property ${name}`,
      );
    }
  }
  return problems;
}

function styleSources(root: string): readonly StyleSource[] {
  const sources: StyleSource[] = [];
  for (const filePath of listFiles(root)) {
    const text = readFileSync(filePath, "utf8");
    if (isCssFile(filePath)) {
      sources.push({ filePath, text });
    }
  }
  return sources;
}
