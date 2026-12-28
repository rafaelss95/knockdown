import { parseConfigFileTextToJson } from 'typescript';

export const DATABASE_NAME = 'knockdown';
const RESTORE_POINT_PATTERN = /^--(?:bookmark|timestamp)=\S+$/u;
export const BACKUP_BUCKET = 'knockdown-backups';
const WEEK_IN_MILLISECONDS = 604_800_000;
const WEEKLY_BACKUP_COUNT = 8;
const MONTH_DIGIT_COUNT = 2;
export const MISSING_DAILY_RUN_QUERY =
  "SELECT COUNT(*) AS missing_count FROM purchase_groups WHERE is_deleted = 0 AND NOT EXISTS (SELECT 1 FROM activities WHERE activities.group_id = purchase_groups.id AND activities.kind = 'daily-run' AND activities.created_at >= date('now'))";

export function isMissingCloudflareCredentials(
  environment: Readonly<Record<string, string | undefined>>,
): boolean {
  const token = environment.CLOUDFLARE_API_TOKEN ?? '';
  const accountId = environment.CLOUDFLARE_ACCOUNT_ID ?? '';
  return token.length === 0 || accountId.length === 0;
}

export function databaseIdFrom(listOutput: string, name: string = DATABASE_NAME): string | null {
  const parsed: unknown = JSON.parse(listOutput);
  if (!Array.isArray(parsed)) {
    return null;
  }
  const entries: ReadonlyArray<unknown> = parsed;
  const uuid = fieldOf(
    entries.find((entry) => fieldOf(entry, 'name') === name),
    'uuid',
  );
  return typeof uuid === 'string' ? uuid : null;
}

export function backupKeys(moment: Date): ReadonlyArray<string> {
  const weekSlot = Math.floor(moment.getTime() / WEEK_IN_MILLISECONDS) % WEEKLY_BACKUP_COUNT;
  const month = String(moment.getUTCMonth() + 1).padStart(MONTH_DIGIT_COUNT, '0');
  return [`weekly/week-${String(weekSlot)}.sql.gz`, `monthly/month-${month}.sql.gz`];
}

export function missingDailyRunCountFrom(executeOutput: string): number {
  const [row] = resultRows(executeOutput);
  const count = fieldOf(row, 'missing_count');
  if (typeof count !== 'number') {
    throw new TypeError('The daily run query did not answer with a count.');
  }
  return count;
}

export function resultRows(executeOutput: string): ReadonlyArray<unknown> {
  const parsed: unknown = JSON.parse(executeOutput);
  const statements: ReadonlyArray<unknown> = Array.isArray(parsed) ? parsed : [];
  const [statement] = statements;
  const results = fieldOf(statement, 'results');
  return Array.isArray(results) ? results : [];
}

export function fieldOf(value: unknown, name: string): unknown {
  if (typeof value !== 'object' || value == null) {
    return null;
  }
  return Object.fromEntries(Object.entries(value))[name];
}

export function restorePointFrom(commandArguments: ReadonlyArray<string>): string | null {
  return commandArguments.find((argument) => RESTORE_POINT_PATTERN.test(argument)) ?? null;
}

export function wranglerConfigurationFrom(text: string): unknown {
  return fieldOf(parseConfigFileTextToJson('wrangler.jsonc', text), 'config');
}
