import { wrangler, writtenDeployConfiguration } from '#scripts/cloudflare';
import {
  DATABASE_NAME,
  deploySettings,
  missingDailyRunCountFrom,
  MISSING_DAILY_RUN_QUERY,
} from '#source/checks/deployment';

const settings = deploySettings(process.env);
if (settings == null) {
  process.stderr.write('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.\n');
  process.exitCode = 1;
} else {
  const configurationFile = writtenDeployConfiguration(settings, false);
  const missingCount = missingDailyRunCountFrom(
    wrangler([
      'd1',
      'execute',
      DATABASE_NAME,
      '--remote',
      '--json',
      '--command',
      MISSING_DAILY_RUN_QUERY,
      '--config',
      configurationFile,
    ]),
  );
  if (missingCount === 0) {
    process.stdout.write('Every group has a daily run today.\n');
  } else {
    process.stderr.write(
      `${String(missingCount)} group(s) have no daily run today. Open the Worker logs and look for daily-run-failed.\n`,
    );
    process.exitCode = 1;
  }
}
