import { readFileSync, writeFileSync } from 'node:fs';
import { stripBlankLinesInsideFunctions } from '#source/checks/blank-line-rules.ts';
import { isAstroFile, isScriptFile } from '#source/checks/file-kinds.ts';
import { listFiles } from '#source/checks/files.ts';

const root = process.cwd();
const check = process.argv.includes('--check');
const problems: string[] = [];

for (const filePath of listFiles(root)) {
  if (!isChecked(filePath)) {
    continue;
  }
  const source = readFileSync(filePath, 'utf8');
  const stripped = stripBlankLinesInsideFunctions(filePath, source);
  if (stripped === source) {
    continue;
  }
  const relative = filePath.slice(root.length + 1);
  if (check) {
    problems.push(relative);
    continue;
  }
  writeFileSync(filePath, stripped);
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(problem);
  }
  process.exitCode = 1;
}

function isChecked(filePath: string): boolean {
  return isAstroFile(filePath) || isScriptFile(filePath);
}
