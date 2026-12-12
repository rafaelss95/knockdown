import { writeFileSync } from 'node:fs';
import { diagramPath, diagramProblems, domainDiagram } from '#source/checks/domain-diagram';
import { reportProblems } from '#source/checks/report';

const CHECK_FLAG = '--check';
const root = process.cwd();

if (process.argv.includes(CHECK_FLAG)) {
  process.exitCode = reportProblems(diagramProblems(root));
} else {
  writeFileSync(diagramPath(root), domainDiagram(root));
}
