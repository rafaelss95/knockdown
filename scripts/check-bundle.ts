import { join } from 'node:path';
import { bundleProblems } from '#source/checks/bundle-budget';
import { reportProblems } from '#source/checks/report';

process.exitCode = reportProblems(await bundleProblems(join(process.cwd(), 'dist')));
