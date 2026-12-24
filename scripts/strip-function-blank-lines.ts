import { readFileSync, writeFileSync } from 'node:fs';
import { stripBlankLinesInsideFunctions } from '#source/checks/blank-line-rules';
import { isScriptFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';
import { reportProblems } from '#source/checks/report';

const root = process.cwd();
const check = process.argv.includes('--check');
const problems: string[] = [];

for (const filePath of listFiles(root)) {
  if (!isScriptFile(filePath)) {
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

process.exitCode = reportProblems(problems);
