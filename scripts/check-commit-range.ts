import { commitRangeProblems, gitCommandRunner } from "#source/checks/commit-range.ts";
import { reportProblems } from "#source/checks/report.ts";

process.exitCode = reportProblems(commitRangeProblems(gitCommandRunner));
