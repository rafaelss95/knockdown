import { expect, test } from 'vitest';
import {
  clientDomainProblems,
  ExportKind,
  exportKinds,
  missingMigrationFiles,
} from '#source/checks/client-domain-rules';
import { writeTree } from '#tests/temporary-files';

test('lets the client take enums, types, and constants from the domain but not its rules', () => {
  const root = writeTree({
    'source/client/features/bids/new-bid.tsx': [
      "import type { Bid } from '#source/domain/bid';",
      "import { BidProgressStatus, bidLimit, isAboveCeiling, type BidTerms } from '#source/domain/bid';",
      'export const view = [BidProgressStatus.PLACED, bidLimit, isAboveCeiling];',
    ].join('\n'),
    'source/domain/bid.ts': [
      "export enum BidProgressStatus { PLACED = 'placed' }",
      'export const bidLimit = 3;',
      'export type Bid = { progressStatus: BidProgressStatus };',
      'export type BidTerms = { limit: number };',
      'export function isAboveCeiling(): boolean { return true; }',
    ].join('\n'),
  });
  expect(clientDomainProblems(root, {})).toEqual([
    'source/client/features/bids/new-bid.tsx calls the domain rule isAboveCeiling; have the API send its result (D-95)',
  ]);
  expect(
    clientDomainProblems(root, {
      'source/client/features/bids/new-bid.tsx': ['isAboveCeiling', 'nextProgressStatuses'],
      'source/client/gone.ts': ['bidLimit'],
    }),
  ).toEqual([
    'source/client/features/bids/new-bid.tsx no longer calls nextProgressStatuses; take it off the client domain migration list',
  ]);
  expect(missingMigrationFiles(root, { 'source/client/gone.ts': ['bidLimit'] })).toEqual([
    'source/client/gone.ts does not exist; take it off the client domain migration list',
  ]);
});

test('tells the kind of each export of a domain module', () => {
  const kinds = exportKinds(
    [
      "export enum Color { RED = 'red' }",
      "export const colors = ['red'] as const;",
      'export const pick = (): string => "red";',
      'export function mix(): string { return "red"; }',
      'const hidden = 1;',
    ].join('\n'),
  );
  expect([...kinds]).toEqual([
    ['Color', ExportKind.VALUE],
    ['colors', ExportKind.VALUE],
    ['pick', ExportKind.LOGIC],
    ['mix', ExportKind.LOGIC],
  ]);
});

test('accepts this repository and keeps its migration list current', () => {
  expect(clientDomainProblems(process.cwd())).toEqual([]);
  expect(missingMigrationFiles(process.cwd())).toEqual([]);
});
