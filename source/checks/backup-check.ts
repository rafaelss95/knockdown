import { fieldOf, resultRows, wranglerConfigurationFrom } from '#source/checks/deployment';

export const RESTORE_CHECK_DATABASE_NAME = 'knockdown-restore-check';
export const MAXIMUM_CHECKED_ROW_COUNT = 20_000;
const JSON_INDENT_IN_SPACES = 2;
export const TABLE_NAMES_QUERY =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND substr(name, 1, 7) != 'sqlite_' AND substr(name, 1, 4) != '_cf_' ORDER BY name";

export function tableNamesFrom(executeOutput: string): ReadonlyArray<string> {
  const names: string[] = [];
  for (const row of resultRows(executeOutput)) {
    const name = fieldOf(row, 'name');
    if (typeof name !== 'string') {
      throw new TypeError('The table list did not answer with names.');
    }
    names.push(name);
  }
  return names;
}

export function rowCountQuery(tableNames: ReadonlyArray<string>): string {
  const counts = tableNames.map((name) => {
    const quoted = `"${name.replaceAll('"', '""')}"`;
    return `(SELECT COUNT(*) FROM ${quoted}) AS ${quoted}`;
  });
  return `SELECT ${counts.join(', ')}`;
}

export function rowCountsFrom(executeOutput: string): ReadonlyMap<string, number> {
  const [row] = resultRows(executeOutput);
  if (typeof row !== 'object' || row == null) {
    throw new TypeError('The row count did not answer with a row.');
  }
  const counts = new Map<string, number>();
  for (const [name, count] of Object.entries(row)) {
    if (typeof count !== 'number') {
      throw new TypeError(`The row count of ${name} is not a number.`);
    }
    counts.set(name, count);
  }
  return counts;
}

export function totalRowCount(counts: ReadonlyMap<string, number>): number {
  let total = 0;
  for (const count of counts.values()) {
    total += count;
  }
  return total;
}

export function restoreProblems(counts: RestoreCounts): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const [name, before] of counts.before) {
    const restored = counts.restored.get(name);
    const after = counts.after.get(name) ?? before;
    if (restored == null) {
      problems.push(`${name} is missing from the restored database`);
      continue;
    }
    if (restored < before || restored > after) {
      problems.push(
        `${name} has ${String(restored)} rows restored, outside the ${String(before)} to ${String(after)} production had`,
      );
    }
  }
  return problems;
}

export function restoreCheckConfiguration(baseText: string, databaseId: string): string {
  const base = wranglerConfigurationFrom(baseText);
  return `${JSON.stringify(
    {
      compatibility_date: fieldOf(base, 'compatibility_date'),
      d1_databases: [
        {
          binding: 'RESTORE_CHECK',
          database_id: databaseId,
          database_name: RESTORE_CHECK_DATABASE_NAME,
        },
      ],
      name: RESTORE_CHECK_DATABASE_NAME,
    },
    null,
    JSON_INDENT_IN_SPACES,
  )}\n`;
}

export type RestoreCounts = {
  after: ReadonlyMap<string, number>;
  before: ReadonlyMap<string, number>;
  restored: ReadonlyMap<string, number>;
};
