import { reportProblems } from '#source/checks/report.ts';
import { checkSourceRules } from '#source/checks/source-rules.ts';

process.exitCode = reportProblems(checkSourceRules(process.cwd()));
