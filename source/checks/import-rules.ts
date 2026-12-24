const extensionImportPattern =
  /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\bvi\.mock\(\s*)["'](#[^"']+\.tsx?)["']/gu;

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

export function importExtensionProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  for (const match of text.matchAll(extensionImportPattern)) {
    const [, specifier = ''] = match;
    problems.push(`${filePath} imports ${specifier} with its extension; drop the .ts or .tsx`);
  }
  return problems;
}
