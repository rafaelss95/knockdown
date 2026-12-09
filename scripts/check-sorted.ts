import { reportProblems } from "#source/checks/report.ts";
import { checkSorted } from "#source/checks/sorted.ts";

process.exitCode = reportProblems(checkSorted(process.cwd()));
