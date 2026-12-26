import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { appliedMigrationFingerprints } from '#source/checks/applied-migrations';

const LAST_MIGRATION_BEFORE_THE_RULE_NUMBER = 31;
const FINGERPRINT_BASE = 257n;
const FINGERPRINT_MODULUS = 2_305_843_009_213_693_951n;
const HEXADECIMAL_RADIX = 16;
const encoder = new TextEncoder();
const MIGRATION_PATH_PATTERN = /(?:^|\/)migrations\/((\d{4})_[\w-]+\.sql)$/u;
const BREAKING_CHANGE_PATTERN = /\b(?:DROP\s+(?:COLUMN|TABLE)|RENAME\s+(?:COLUMN|TO))\b/iu;

export function migrationProblems(filePath: string, text: string): ReadonlyArray<string> {
  const match = MIGRATION_PATH_PATTERN.exec(filePath.replaceAll('\\', '/'));
  if (match == null) {
    return [];
  }
  const [, fileName = '', number] = match;
  const problems: string[] = [];
  const fingerprint = fingerprintOf(text);
  const recordedFingerprint = appliedMigrationFingerprints[fileName];
  if (recordedFingerprint == null) {
    problems.push(
      `${filePath} has no recorded fingerprint; a push to main applies it, so once it is final add '${fileName}': '${fingerprint}' to source/checks/applied-migrations.ts`,
    );
  } else if (recordedFingerprint !== fingerprint) {
    problems.push(
      `${filePath} changed after production applied it; put the change in a new migration`,
    );
  }
  if (
    numberFrom(number) > LAST_MIGRATION_BEFORE_THE_RULE_NUMBER &&
    BREAKING_CHANGE_PATTERN.test(text)
  ) {
    problems.push(
      `${filePath} renames or drops a column or a table; add the new one first and remove the old one in a later release, so the running Worker keeps working until the new one is live`,
    );
  }
  return problems;
}

function fingerprintOf(text: string): string {
  let fingerprint = 0n;
  for (const byte of encoder.encode(text)) {
    fingerprint = (fingerprint * FINGERPRINT_BASE + BigInt(byte)) % FINGERPRINT_MODULUS;
  }
  return fingerprint.toString(HEXADECIMAL_RADIX);
}
