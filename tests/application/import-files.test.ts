import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import {
  importFile,
  keepImportFile,
  keptImportFileIds,
  retentionStart,
} from '#source/application/import-files.ts';
import { finishListImport } from '#source/application/list-import.ts';
import { signIn } from '#source/application/people.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { groupWithPeople, testPorts } from '#tests/support/ports.ts';

const GZIP_FIRST_BYTE = 31;
const GZIP_SECOND_BYTE = 139;
const DEFLATE_METHOD = 8;
const GZIP_HEAD = [GZIP_FIRST_BYTE, GZIP_SECOND_BYTE, DEFLATE_METHOD, 0];
const TOO_LARGE_BYTE_COUNT = 1_400_001;
const LONG_NAME_LENGTH = 256;
const DAY_IN_MILLISECONDS = 86_400_000;
const OLD_FILE_AGE_IN_DAYS = 91;
const RECENT_COUNT = 10;

function gzip(): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(GZIP_HEAD);
}

function laterPorts(ports: Ports, days: number): Ports {
  return {
    ...ports,
    clock: () => new Date(Date.parse(ports.clock()) + days * DAY_IN_MILLISECONDS).toISOString(),
  };
}

test('keeps a compressed file for the members of the group and hands it back', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  const fileId = await keepImportFile(ports, owner, group.id, {
    content: gzip(),
    fileName: ' lista-se.csv ',
  });
  const file = await importFile(ports, owner, group.id, fileId);
  expect(file.fileName).toBe('lista-se.csv');
  expect([...file.content]).toEqual(GZIP_HEAD);
  await expect(keptImportFileIds(ports, group.id)).resolves.toEqual([fileId]);
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(importFile(ports, stranger, group.id, fileId)).rejects.toThrow(AbsentResourceError);
  await expect(importFile(ports, owner, group.id, 'other')).rejects.toThrow(AbsentResourceError);
});

test('refuses a file without a name, too large, or not compressed', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  const large = new Uint8Array(TOO_LARGE_BYTE_COUNT);
  large.set(GZIP_HEAD);
  const refused = [
    { content: gzip(), fileName: '  ' },
    { content: gzip(), fileName: 'a'.repeat(LONG_NAME_LENGTH) },
    { content: new TextEncoder().encode('a;b'), fileName: 'lista.csv' },
    { content: large, fileName: 'big.csv' },
  ];
  for (const upload of refused) {
    await expect(keepImportFile(ports, owner, group.id, upload)).rejects.toThrow(ValidationError);
  }
});

test('lets a file go after 90 days and removes it at the next upload', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  const oldId = await keepImportFile(ports, owner, group.id, {
    content: gzip(),
    fileName: 'a.csv',
  });
  const later = laterPorts(ports, OLD_FILE_AGE_IN_DAYS);
  await expect(importFile(later, owner, group.id, oldId)).rejects.toThrow(AbsentResourceError);
  await expect(keptImportFileIds(later, group.id)).resolves.toEqual([]);
  const newId = await keepImportFile(later, owner, group.id, {
    content: gzip(),
    fileName: 'b.csv',
  });
  await expect(importFile(ports, owner, group.id, oldId)).rejects.toThrow(AbsentResourceError);
  await expect(keptImportFileIds(later, group.id)).resolves.toEqual([newId]);
  expect(retentionStart('2026-12-11T00:00:00.000Z')).toBe('2026-09-12T00:00:00.000Z');
});

test('names the kept file in the import record and drops an unknown one', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  const fileId = await keepImportFile(ports, owner, group.id, {
    content: gzip(),
    fileName: 'a.csv',
  });
  const report = {
    listedIdentifiers: [],
    origin: 'a.csv',
    rejectedRowCount: 0,
    states: ['SE'],
    summary: { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
  };
  await finishListImport(ports, owner, group.id, { ...report, fileId });
  await finishListImport(ports, owner, group.id, { ...report, fileId: 'unknown' });
  const activities = await ports.activities.recent(group.id, RECENT_COUNT);
  const runs = activities
    .filter((activity) => activity.kind === ActivityKind.LIST_IMPORTED)
    .map((activity) => activity.detail['fileId'] ?? '');
  expect(runs.toSorted()).toEqual(['', fileId]);
});
