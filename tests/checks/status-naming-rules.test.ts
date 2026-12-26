import { expect, test } from 'vitest';
import { statusNamingProblemsIn } from '#source/checks/status-naming-rules';

const FILE_PATH = 'source/domain/sample.ts';
const LIFECYCLE_ENUM = "export enum LotStatus { ACTIVE = 'active', ARCHIVED = 'archived' }";

test('accepts a lifecycle status and qualified status enums', () => {
  const text = [
    LIFECYCLE_ENUM,
    "export enum BidProgressStatus { LOST = 'lost', PLACED = 'placed' }",
    'export type Lot = { status: LotStatus; statuses: readonly LotStatus[] };',
    'export type Bid = { progressStatus: BidProgressStatus };',
    'export const chosen = [LotStatus.ACTIVE].filter((status: LotStatus) => status.length > 0);',
  ].join('\n');
  expect(statusNamingProblemsIn([{ filePath: FILE_PATH, text }])).toStrictEqual([]);
});

test('asks a status enum with other members for its aspect', () => {
  const text = [
    "export enum BidStatus { LOST = 'lost', PLACED = 'placed' }",
    "export enum LotStatus { ACTIVE = 'active', ARCHIVED = 'archived', DELETED = 'deleted' }",
  ].join('\n');
  expect(statusNamingProblemsIn([{ filePath: FILE_PATH, text }])).toStrictEqual([
    `${FILE_PATH} names the enum BidStatus with no aspect, so call it <Entity><Aspect>Status`,
    `${FILE_PATH} names the enum LotStatus with no aspect, so call it <Entity><Aspect>Status`,
  ]);
});

test('keeps a plain status name for the lifecycle enum of another file', () => {
  const other = 'source/client/sample.ts';
  const files = [
    { filePath: FILE_PATH, text: LIFECYCLE_ENUM },
    {
      filePath: other,
      text: [
        'export function label(status: LotStatus): string { return status; }',
        'export function code(status: number): number { return status; }',
        'export type Row = { status: string };',
        'export const [status] = [1];',
        'export const statuses = [1];',
        'export const values = [1].map((status) => status);',
      ].join('\n'),
    },
  ];
  const plainName = 'for something other than active or archived, so name it after its aspect';
  expect(statusNamingProblemsIn(files)).toStrictEqual([
    `${other} declares status ${plainName}`,
    `${other} declares status ${plainName}`,
    `${other} destructures status with no type to tell its aspect, so name it after its aspect`,
    `${other} declares statuses ${plainName}`,
    `${other} declares status ${plainName}`,
  ]);
});
