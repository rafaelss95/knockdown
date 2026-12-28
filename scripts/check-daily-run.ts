import { CONFIGURATION_FILE, executed } from '#scripts/cloudflare';
import {
  DATABASE_NAME,
  isMissingCloudflareCredentials,
  missingDailyRunCountFrom,
  MISSING_DAILY_RUN_QUERY,
} from '#source/checks/deployment';

if (isMissingCloudflareCredentials(process.env)) {
  process.stderr.write('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.\n');
  process.exitCode = 1;
} else {
  const missingCount = missingDailyRunCountFrom(
    executed(DATABASE_NAME, CONFIGURATION_FILE, MISSING_DAILY_RUN_QUERY),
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
