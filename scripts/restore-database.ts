import { interactiveWrangler, writtenDeployConfiguration } from '#scripts/cloudflare';
import { DATABASE_NAME, deploySettings, restorePointFrom } from '#source/checks/deployment';

const settings = deploySettings(process.env);
const RESTORE_POINT = restorePointFrom(process.argv);
if (settings == null || RESTORE_POINT == null) {
  process.stderr.write(
    'Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, and pass --bookmark=<bookmark> or --timestamp=<time>.\n',
  );
  process.exitCode = 1;
} else {
  const configurationFile = writtenDeployConfiguration(settings, false);
  interactiveWrangler([
    'd1',
    'time-travel',
    'restore',
    DATABASE_NAME,
    RESTORE_POINT,
    '--config',
    configurationFile,
  ]);
}
