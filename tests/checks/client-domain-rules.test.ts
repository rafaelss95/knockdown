import { expect, test } from 'vitest';
import { clientDomainProblems, ExportKind, exportKinds } from '#source/checks/client-domain-rules';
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
  expect(clientDomainProblems(root)).toStrictEqual([
    'source/client/features/bids/new-bid.tsx calls the domain rule isAboveCeiling; have the API send its result',
  ]);
});

test('tells the kind of each export of a domain module', () => {
  const kinds = exportKinds(
    [
      "export enum Color { RED = 'red' }",
      "export const colors = ['red'] as const;",
      "export const names = ['red'] as const satisfies ReadonlyArray<string>;",
      "export const warmColors: ReadonlySet<string> = new Set(['red']);",
      'export const pick = (): string => "red";',
      'export function mix(): string { return "red"; }',
      'const hidden = 1;',
    ].join('\n'),
  );
  expect([...kinds]).toStrictEqual([
    ['Color', ExportKind.VALUE],
    ['colors', ExportKind.VALUE],
    ['names', ExportKind.VALUE],
    ['warmColors', ExportKind.VALUE],
    ['pick', ExportKind.LOGIC],
    ['mix', ExportKind.LOGIC],
  ]);
});
