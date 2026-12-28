import { CONFIGURATION_FILE, interactiveWrangler } from '#scripts/cloudflare';
import {
  DATABASE_NAME,
  isMissingCloudflareCredentials,
  restorePointFrom,
} from '#source/checks/deployment';

const RESTORE_POINT = restorePointFrom(process.argv);
if (isMissingCloudflareCredentials(process.env) || RESTORE_POINT == null) {
  process.stderr.write(
    'Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, and pass --bookmark=<bookmark> or --timestamp=<time>.\n',
  );
  process.exitCode = 1;
} else {
  interactiveWrangler([
    'd1',
    'time-travel',
    'restore',
    DATABASE_NAME,
    RESTORE_POINT,
    '--config',
    CONFIGURATION_FILE,
  ]);
}
