import ts from "typescript";

const customMediaPattern = /@custom-media\s+(--[a-z-]+)\s+([^;]+);\n?/gu;

export function expandCustomMedia(css: string): string {
  const queries = new Map<string, string>();
  const withoutDefinitions = css.replaceAll(
    customMediaPattern,
    (_definition, name: string, query: string) => {
      queries.set(name, query.trim());
      return "";
    },
  );
  return withoutDefinitions.replaceAll(/@media \((--[a-z-]+)\)/gu, (usage, name: string) => {
    const query = queries.get(name);
    return query == null ? usage : `@media ${query}`;
  });
}

export function transpileClient(source: string): string {
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}
