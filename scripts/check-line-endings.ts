import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { reportProblems } from '#source/checks/report';

const textExtensions = new Set([
  '.css',
  '.html',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.py',
  '.svg',
  '.ts',
  '.tsx',
  '.yml',
]);
const files = execSync('git ls-files -z', { encoding: 'buffer' })
  .toString('utf8')
  .split('\0')
  .filter((file) => file.length > 0 && textExtensions.has(extname(file)));

const problems: string[] = [];
for (const file of files) {
  if (!existsSync(file)) {
    continue;
  }
  const buffer = readFileSync(file);
  if (buffer.length === 0) {
    continue;
  }
  const text = buffer.toString('utf8');
  if (text.includes('\r\n')) {
    problems.push(`${file} must use lf line endings`);
  }
  if (!text.endsWith('\n')) {
    problems.push(`${file} must end with a newline`);
  }
}

process.exitCode = reportProblems(problems);
