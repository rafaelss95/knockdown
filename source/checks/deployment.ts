import { stripJsonComments } from '#source/checks/oxlint-rules';

const DATABASE_NAME = 'knockdown';
const JSON_INDENT_IN_SPACES = 2;
const restorePointPattern = /^--(?:bookmark|timestamp)=\S+$/u;
const BUILD_KEY = 'build';
const BACKUP_BUCKET = 'knockdown-backups';
const WEEK_IN_MILLISECONDS = 604_800_000;
const WEEKLY_BACKUP_COUNT = 8;
const MONTH_DIGIT_COUNT = 2;
const MISSING_DAILY_RUN_QUERY =
  "SELECT COUNT(*) AS missing_count FROM purchase_groups WHERE is_deleted = 0 AND NOT EXISTS (SELECT 1 FROM activities WHERE activities.group_id = purchase_groups.id AND activities.kind = 'daily-run' AND activities.created_at >= date('now'))";

export function deploySettings(
  environment: Readonly<Record<string, string | undefined>>,
): DeploySettings | null {
  const token = environment.CLOUDFLARE_API_TOKEN ?? '';
  const accountId = environment.CLOUDFLARE_ACCOUNT_ID ?? '';
  if (token.length === 0 || accountId.length === 0) {
    return null;
  }
  return {
    accessAudience: environment.ACCESS_AUDIENCE ?? '',
    accessTeamDomain: environment.ACCESS_TEAM_DOMAIN ?? '',
  };
}

export function databaseName(): string {
  return DATABASE_NAME;
}

export function databaseIdFrom(listOutput: string, name: string = DATABASE_NAME): string | null {
  const parsed: unknown = JSON.parse(listOutput);
  if (!Array.isArray(parsed)) {
    return null;
  }
  const entries: readonly unknown[] = parsed;
  for (const entry of entries) {
    if (typeof entry !== 'object' || entry == null) {
      continue;
    }
    const record: Readonly<Record<string, unknown>> = Object.fromEntries(Object.entries(entry));
    if (record.name === name && typeof record.uuid === 'string') {
      return record.uuid;
    }
  }
  return null;
}

export function backupBucket(): string {
  return BACKUP_BUCKET;
}

export function backupKeys(moment: Date): readonly string[] {
  const weekSlot = Math.floor(moment.getTime() / WEEK_IN_MILLISECONDS) % WEEKLY_BACKUP_COUNT;
  const month = String(moment.getUTCMonth() + 1).padStart(MONTH_DIGIT_COUNT, '0');
  return [`weekly/week-${String(weekSlot)}.sql.gz`, `monthly/month-${month}.sql.gz`];
}

export function missingDailyRunQuery(): string {
  return MISSING_DAILY_RUN_QUERY;
}

export function missingDailyRunCountFrom(executeOutput: string): number {
  const [row] = resultRows(executeOutput);
  const count = fieldOf(row, 'missing_count');
  if (typeof count !== 'number') {
    throw new TypeError('The daily run query did not answer with a count.');
  }
  return count;
}

export function resultRows(executeOutput: string): readonly unknown[] {
  const parsed: unknown = JSON.parse(executeOutput);
  const statements: readonly unknown[] = Array.isArray(parsed) ? parsed : [];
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

export function restorePointFrom(commandArguments: readonly string[]): string | null {
  return commandArguments.find((argument) => restorePointPattern.test(argument)) ?? null;
}

export function deployConfiguration(
  baseText: string,
  databaseId: string,
  settings: DeploySettings,
): string {
  const base: unknown = JSON.parse(stripJsonComments(baseText));
  if (typeof base !== 'object' || base == null) {
    throw new TypeError('wrangler.json is not an object');
  }
  const configuration: Record<string, unknown> = Object.fromEntries(
    Object.entries(base).filter(([key]) => key !== BUILD_KEY),
  );
  configuration.d1_databases = [
    {
      binding: 'DATABASE',
      database_id: databaseId,
      database_name: DATABASE_NAME,
      migrations_dir: 'migrations',
    },
  ];
  configuration.vars = {
    ...textEntries(configuration.vars),
    ACCESS_AUDIENCE: settings.accessAudience,
    ACCESS_TEAM_DOMAIN: settings.accessTeamDomain,
    AUTHENTICATION_MODE: 'access',
  };
  return `${JSON.stringify(configuration, null, JSON_INDENT_IN_SPACES)}\n`;
}

function textEntries(value: unknown): Readonly<Record<string, string>> {
  if (typeof value !== 'object' || value == null) {
    return {};
  }
  const entries: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'string') {
      continue;
    }
    entries[key] = entry;
  }
  return entries;
}

export type DeploySettings = { accessAudience: string; accessTeamDomain: string };
