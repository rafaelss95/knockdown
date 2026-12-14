import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createDatabase, wrangler, writtenDeployConfiguration } from '#scripts/cloudflare';
import {
  maximumCheckedRowCount,
  restoreCheckConfiguration,
  restoreCheckDatabaseName,
  restoreProblems,
  rowCountQuery,
  rowCountsFrom,
  tableNamesFrom,
  tableNamesQuery,
  totalRowCount,
} from '#source/checks/backup-check';
import {
  backupBucket,
  backupKeys,
  databaseIdFrom,
  databaseName,
  deploySettings,
} from '#source/checks/deployment';

const EXPORT_FILE = 'knockdown-backup.sql';
const COMPRESSED_FILE = `${EXPORT_FILE}.gz`;
const RESTORE_FILE = 'knockdown-restore.sql';
const DOWNLOADED_FILE = `${RESTORE_FILE}.gz`;
const RESTORE_CONFIGURATION_FILE = 'wrangler.restore-check.json';
const settings = deploySettings(process.env);
if (settings == null) {
  process.stderr.write('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.\n');
  process.exitCode = 1;
} else {
  const configurationFile = writtenDeployConfiguration(settings, false);
  const tableNames = tableNamesFrom(executed(databaseName(), configurationFile, tableNamesQuery()));
  const countQuery = rowCountQuery(tableNames);
  const before = rowCountsFrom(executed(databaseName(), configurationFile, countQuery));
  wrangler([
    'd1',
    'export',
    databaseName(),
    '--remote',
    '--skip-confirmation',
    '--output',
    EXPORT_FILE,
    '--config',
    configurationFile,
  ]);
  const after = rowCountsFrom(executed(databaseName(), configurationFile, countQuery));
  execFileSync('gzip', ['--force', EXPORT_FILE]);
  const keys = backupKeys(new Date());
  for (const key of keys) {
    wrangler([
      'r2',
      'object',
      'put',
      `${backupBucket()}/${key}`,
      '--file',
      COMPRESSED_FILE,
      '--content-type',
      'application/gzip',
      '--remote',
      '--config',
      configurationFile,
    ]);
  }
  process.stdout.write(`Saved the backup as ${keys.join(' and ')} in ${backupBucket()}.\n`);
  const rowCount = totalRowCount(after);
  const [checkedKey = ''] = keys;
  if (rowCount > maximumCheckedRowCount()) {
    process.stdout.write(
      `Skipped the restore check: ${String(rowCount)} rows would pass half of the daily rows written of the Free plan.\n`,
    );
  } else {
    const problems = restoredProblems(`${backupBucket()}/${checkedKey}`, countQuery, {
      after,
      before,
    });
    if (problems.length === 0) {
      process.stdout.write(
        `The backup restores: ${String(tableNames.length)} tables and ${String(rowCount)} rows match production.\n`,
      );
    } else {
      process.stderr.write(`The backup does not restore:\n${problems.join('\n')}\n`);
      process.exitCode = 1;
    }
  }
}

function executed(database: string, configuration: string, query: string): string {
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

function restoredProblems(
  objectPath: string,
  countQuery: string,
  production: ProductionCounts,
): readonly string[] {
  wrangler(['r2', 'object', 'get', objectPath, '--file', DOWNLOADED_FILE, '--remote']);
  execFileSync('gzip', ['--decompress', '--force', DOWNLOADED_FILE]);
  const name = restoreCheckDatabaseName();
  removeDatabase(name);
  createDatabase(name);
  const databaseId = databaseIdFrom(wrangler(['d1', 'list', '--json']), name);
  if (databaseId == null) {
    throw new Error('The restore check database could not be created.');
  }
  writeFileSync(
    RESTORE_CONFIGURATION_FILE,
    restoreCheckConfiguration(readFileSync('wrangler.json', 'utf8'), databaseId),
  );
  try {
    wrangler([
      'd1',
      'execute',
      name,
      '--remote',
      '--yes',
      '--file',
      RESTORE_FILE,
      '--config',
      RESTORE_CONFIGURATION_FILE,
    ]);
    const restored = rowCountsFrom(executed(name, RESTORE_CONFIGURATION_FILE, countQuery));
    return restoreProblems({ ...production, restored });
  } finally {
    removeDatabase(name);
  }
}

function removeDatabase(name: string): void {
  if (databaseIdFrom(wrangler(['d1', 'list', '--json']), name) != null) {
    wrangler(['d1', 'delete', name, '--skip-confirmation']);
  }
}

type ProductionCounts = { after: ReadonlyMap<string, number>; before: ReadonlyMap<string, number> };
