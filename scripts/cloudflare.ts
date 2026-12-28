import { execFileSync } from 'node:child_process';

export const CONFIGURATION_FILE = 'wrangler.jsonc';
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
