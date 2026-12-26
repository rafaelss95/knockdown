import { join } from 'node:path';
import { bundleProblems } from '#source/checks/bundle-budget';
import { reportProblems } from '#source/checks/report';

const distributionFolder = join(process.cwd(), 'dist');
process.exitCode = reportProblems(await bundleProblems(distributionFolder));
