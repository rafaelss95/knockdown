import { reportProblems } from '#source/checks/report';
import { styleProblems } from '#source/checks/stylelint/style-lint';

const FIX_FLAG = '--fix';

process.exitCode = reportProblems(
  await styleProblems(process.cwd(), process.argv.includes(FIX_FLAG)),
);
