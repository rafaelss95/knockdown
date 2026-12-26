import { join } from 'node:path';
import { bundleProblems } from '#source/checks/bundle-budget';
import { reportProblems } from '#source/checks/report';

const DISTRIBUTION_FOLDER = join(process.cwd(), 'dist');
process.exitCode = reportProblems(await bundleProblems(DISTRIBUTION_FOLDER));
