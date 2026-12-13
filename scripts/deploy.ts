import { execFileSync } from 'node:child_process';
import { wrangler, writtenDeployConfiguration } from '#scripts/cloudflare';
import { databaseName, deploySettings } from '#source/checks/deployment';

const settings = deploySettings(process.env);
if (settings == null) {
  process.stdout.write(
    'Skipping the deploy: CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is not set.\n',
  );
} else {
  const configurationFile = writtenDeployConfiguration(settings, true);
  execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
  const restoreTime = new Date().toISOString();
  process.stdout.write(
    `Restore point before the migrations: ${restoreTime}\nTo go back: npm run database:restore -- --timestamp=${restoreTime}\n`,
  );
  process.stdout.write(
    wrangler([
      'd1',
      'migrations',
      'apply',
      databaseName(),
      '--remote',
      '--config',
      configurationFile,
    ]),
  );
  process.stdout.write(wrangler(['deploy', '--config', configurationFile]));
}
