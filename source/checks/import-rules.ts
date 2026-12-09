import { existsSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { isScriptFile } from "#source/checks/file-kinds.ts";
import { listFiles } from "#source/checks/files.ts";

const hashImportPattern = /(?:\bfrom\s+|\bimport\s+)["'](#[^"']+)["']/gu;
const cycleRoots = new Set(["scripts", "source"]);

export function relativeImportProblems(filePath: string, text: string): readonly string[] {
  const pattern =
    /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*|@import\s+(?:url\(\s*)?)["'](\.\.?\/[^"']+)["']/gu;
  const problems: string[] = [];
  for (const match of text.matchAll(pattern)) {
    const specifier = match[1];
    if (specifier == null) {
      continue;
    }
    problems.push(`${filePath} uses a relative import ${specifier}`);
  }
  return problems;
}

export function importCycleProblems(root: string): readonly string[] {
  if (!existsSync(join(root, "package.json"))) {
    return [];
  }
  const aliases = readImportAliases(root);
  const modulePaths = new Set<string>();
  const edges = new Map<string, Set<string>>();
  for (const filePath of listFiles(root)) {
    const normalizedPath = normalize(filePath);
    if (!isCycleModule(normalizedPath, root)) {
      continue;
    }
    modulePaths.add(normalizedPath);
    const text = readFileSync(filePath, "utf8");
    const neighbors = new Set<string>();
    for (const match of text.matchAll(hashImportPattern)) {
      const specifier = match[1];
      if (specifier == null) {
        continue;
      }
      const resolved = resolveHashImport(root, aliases, specifier);
      if (resolved == null || !isCycleModule(resolved, root)) {
        continue;
      }
      neighbors.add(resolved);
    }
    edges.set(normalizedPath, neighbors);
  }
  const cycles = findCycles(modulePaths, edges);
  return cycles.map((cycle) => {
    const chain = cycle.map((path) => path.replace(`${root}/`, ""));
    return `import cycle: ${chain.join(" -> ")}`;
  });
}

function isCycleModule(filePath: string, root: string): boolean {
  const relative = filePath.replace(`${root}/`, "");
  const top = relative.split("/")[0];
  if (!cycleRoots.has(top ?? "")) {
    return false;
  }
  return isScriptFile(relative);
}

type ImportAlias = {
  prefix: string;
  target: string;
};

type ImportAliases = readonly ImportAlias[];

type PackageImportsField = {
  imports?: Record<string, string>;
};

function readImportAliases(root: string): ImportAliases {
  const packagePath = join(root, "package.json");
  const packageText = readFileSync(packagePath, "utf8");
  const packageJson = JSON.parse(packageText) as PackageImportsField;
  const imports = packageJson.imports ?? {};
  return Object.entries(imports)
    .map(([key, target]) => ({
      prefix: key.replace(/\*$/u, ""),
      target,
    }))
    .sort((left, right) => right.prefix.length - left.prefix.length);
}

function resolveHashImport(root: string, aliases: ImportAliases, specifier: string): string | null {
  for (const alias of aliases) {
    if (!specifier.startsWith(alias.prefix)) {
      continue;
    }
    const rest = specifier.slice(alias.prefix.length);
    const mapped = alias.target.replace(/\*$/u, rest);
    const candidate = normalize(join(root, mapped));
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function findCycles(
  modulePaths: Set<string>,
  edges: Map<string, Set<string>>,
): readonly (readonly string[])[] {
  const visited = new Set<string>();
  const stack = new Set<string>();
  const found: string[][] = [];
  for (const modulePath of modulePaths) {
    depthFirstCycle(modulePath, edges, visited, stack, [], found);
  }
  return found;
}

function depthFirstCycle(
  modulePath: string,
  edges: Map<string, Set<string>>,
  visited: Set<string>,
  stack: Set<string>,
  path: string[],
  found: string[][],
): void {
  if (stack.has(modulePath)) {
    const start = path.indexOf(modulePath);
    if (start >= 0) {
      found.push([...path.slice(start), modulePath]);
    }
    return;
  }
  if (visited.has(modulePath)) {
    return;
  }
  visited.add(modulePath);
  stack.add(modulePath);
  path.push(modulePath);
  const neighbors = edges.get(modulePath) ?? new Set();
  for (const neighbor of neighbors) {
    depthFirstCycle(neighbor, edges, visited, stack, path, found);
  }
  path.pop();
  stack.delete(modulePath);
}
