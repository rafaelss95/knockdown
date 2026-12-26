const MAXIMUM_LINE_COUNT = 1000;
const exemptFiles = ['package-lock.json'] as const;

export function fileSizeProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (exemptFiles.some((name) => filePath.endsWith(name))) {
    return [];
  }
  const lineCount = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  if (lineCount <= MAXIMUM_LINE_COUNT) {
    return [];
  }
  return [
    `${filePath} has ${String(lineCount)} lines; split it by responsibility so no file passes ${String(MAXIMUM_LINE_COUNT)}`,
  ];
}
