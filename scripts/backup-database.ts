import { execFileSync } from 'node:child_process';
import { wrangler, writtenDeployConfiguration } from '#scripts/cloudflare';
import { backupBucket, backupKeys, databaseName, deploySettings } from '#source/checks/deployment';

const EXPORT_FILE = 'knockdown-backup.sql';
const COMPRESSED_FILE = `${EXPORT_FILE}.gz`;
const settings = deploySettings(process.env);
if (settings == null) {
  process.stderr.write('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.\n');
  process.exitCode = 1;
} else {
  const configurationFile = writtenDeployConfiguration(settings, false);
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
}
