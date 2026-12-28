import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import type { DeploySettings } from '#source/checks/deployment';
import { databaseIdFrom, DATABASE_NAME, deployConfiguration } from '#source/checks/deployment';
import { MissingDatabaseError } from '#source/checks/missing-database-error';

const DEPLOY_CONFIGURATION_FILE = 'wrangler.deploy.json';
const DATABASE_LOCATION = 'enam';

export function wrangler(commandArguments: ReadonlyArray<string>): string {
  return execFileSync('pnpm', ['exec', 'wrangler', ...commandArguments], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

export function interactiveWrangler(commandArguments: ReadonlyArray<string>): void {
  execFileSync('pnpm', ['exec', 'wrangler', ...commandArguments], { stdio: 'inherit' });
}

export function executed(database: string, configuration: string, query: string): string {
  return wrangler([
    'd1',
    'execute',
    database,
    '--remote',
    '--json',
    '--command',
    query,
    '--config',
    configuration,
  ]);
}

export function createDatabase(name: string): void {
  wrangler(['d1', 'create', name, '--location', DATABASE_LOCATION]);
}

export function writtenDeployConfiguration(settings: DeploySettings, isCreating: boolean): string {
  let databaseId = databaseIdFrom(wrangler(['d1', 'list', '--json']));
  if (databaseId == null && isCreating) {
    createDatabase(DATABASE_NAME);
    databaseId = databaseIdFrom(wrangler(['d1', 'list', '--json']));
  }
  if (databaseId == null) {
    throw new MissingDatabaseError('The D1 database could not be found or created.');
  }
  writeFileSync(
    DEPLOY_CONFIGURATION_FILE,
    deployConfiguration(readFileSync('wrangler.json', 'utf8'), databaseId, settings),
  );
  return DEPLOY_CONFIGURATION_FILE;
}
