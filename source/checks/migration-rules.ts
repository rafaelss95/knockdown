const LAST_APPLIED_MIGRATION_NUMBER = 30;
const migrationPathPattern = /(?:^|\/)migrations\/(\d{4})_[\w-]+\.sql$/u;
const breakingChangePattern = /\b(?:DROP\s+(?:COLUMN|TABLE)|RENAME\s+(?:COLUMN|TO))\b/iu;

export function migrationProblems(filePath: string, text: string): readonly string[] {
  const match = migrationPathPattern.exec(filePath.replaceAll('\\', '/'));
  if (match == null) {
    return [];
  }
  const [, number = ''] = match;
  if (Number(number) <= LAST_APPLIED_MIGRATION_NUMBER || !breakingChangePattern.test(text)) {
    return [];
  }
  return [
    `${filePath} renames or drops a column or a table; add the new one first and remove the old one in a later release, so the running Worker keeps working until the new one is live`,
  ];
}
