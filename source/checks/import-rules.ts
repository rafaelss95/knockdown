const extensionImportPattern =
  /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\bvi\.mock\(\s*)["'](#[^"']+\.tsx?)["']/gu;

export function relativeImportProblems(filePath: string, text: string): ReadonlyArray<string> {
  const pattern =
    /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*|@import\s+(?:url\(\s*)?)["'](\.\.?\/[^"']+)["']/gu;
  const problems: string[] = [];
  for (const [, specifier = ''] of text.matchAll(pattern)) {
    problems.push(`${filePath} uses a relative import ${specifier}`);
  }
  return problems;
}

export function importExtensionProblems(filePath: string, text: string): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const [, specifier = ''] of text.matchAll(extensionImportPattern)) {
    problems.push(`${filePath} imports ${specifier} with its extension; drop the .ts or .tsx`);
  }
  return problems;
}
