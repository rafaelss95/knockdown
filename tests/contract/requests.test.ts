import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { carriedProblems } from '#source/contract/carried-problems';
import { endpoints, HttpMethod } from '#source/contract/endpoints';
import { requestParsers } from '#source/contract/request-parsers';
import {
  parseLotMoveRequest,
  parseDebtRequest,
  parseDisplayNameRequest,
  parseEmptyRequest,
  parseFileRequest,
  parseListingReadingRequest,
  parseLotSelectionRequest,
  parseMoveRequest,
  parseNewGroupRequest,
  parseVoteRequest,
} from '#source/contract/requests';
import { DebtKind, DebtPayer, DebtProblem, DebtPaymentStatus } from '#source/domain/debt';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { SelectionProblem } from '#source/domain/lot-selection';

const BODY_PROBLEM = 'request-body';
const FILE_PROBLEM = 'request-file';
const FILE_TEXT = 'gzip';

function problemsOf(read: () => unknown): ReadonlyArray<string> | null {
  try {
    read();
  } catch (error) {
    return carriedProblems(error);
  }
  return [];
}

function unparsedPosts(): ReadonlyArray<string> {
  return Object.values(endpoints)
    .flatMap(({ method, path, request }) =>
      method === HttpMethod.POST && request == null ? [path] : [],
    )
    .toSorted();
}

test('gives every JSON endpoint the parser the Worker and the client share', () => {
  expect(unparsedPosts()).toStrictEqual([endpoints.finishImport.path, endpoints.sendListPart.path]);
  const reads = Object.values(endpoints).filter((endpoint) => endpoint.method === HttpMethod.GET);
  const parsedReads = reads.filter((endpoint) => endpoint.request != null);
  expect(parsedReads).toStrictEqual([]);
  expect(endpoints.createGroup.request?.(requestParsers)).toBe(parseNewGroupRequest);
  expect(endpoints.renameMe.request?.(requestParsers)).toBe(parseDisplayNameRequest);
});

test('reads typed requests and trims their texts', () => {
  expect(parseDisplayNameRequest({ displayName: ' Ana ' })).toStrictEqual({ displayName: 'Ana' });
  expect(parseListingReadingRequest({ link: ' https://x ', text: '' })).toStrictEqual({
    link: 'https://x',
    text: '',
  });
  expect(parseMoveRequest({ reason: 'ok', to: FunnelColumn.IN_ANALYSIS })).toStrictEqual({
    reason: 'ok',
    to: FunnelColumn.IN_ANALYSIS,
  });
  expect(
    parseVoteRequest({ choice: VoteChoice.FOR, subject: DecisionSubject.ENTER_AUCTION }),
  ).toStrictEqual({ choice: VoteChoice.FOR, subject: DecisionSubject.ENTER_AUCTION });
  expect(parseEmptyRequest({})).toStrictEqual({});
  const bytes = new TextEncoder().encode(FILE_TEXT);
  expect(parseFileRequest(bytes)).toStrictEqual(bytes);
});

test('refuses bodies of the wrong shape with the problems the API answers', () => {
  expect(problemsOf(() => parseNewGroupRequest(null))).toStrictEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest([]))).toStrictEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest({ name: 7 }))).toStrictEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseEmptyRequest('x'))).toStrictEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseFileRequest({}))).toStrictEqual([FILE_PROBLEM]);
  expect(problemsOf(() => parseMoveRequest({ to: 'nowhere' }))).toStrictEqual(['column']);
  expect(problemsOf(() => parseVoteRequest({ choice: VoteChoice.FOR }))).toStrictEqual(['vote']);
  const debt = {
    kind: DebtKind.CONDOMINIUM,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.OPEN,
  };
  expect(problemsOf(() => parseDebtRequest({ ...debt, kind: 'unknown-kind' }))).toStrictEqual([
    'debt',
    DebtProblem.AMOUNTS,
  ]);
  expect(problemsOf(() => parseDebtRequest(debt))).toStrictEqual([DebtProblem.AMOUNTS]);
  expect(carriedProblems(new TypeError('X.'))).toBeNull();
  expect(carriedProblems(new ValidationError([DebtProblem.AMOUNTS]))).toStrictEqual([
    DebtProblem.AMOUNTS,
  ]);
});

test('reads a selection of lots and a column for them before anything is sent', () => {
  expect(parseLotSelectionRequest({ opportunityIds: [' lot-1 ', 'lot-2'] })).toStrictEqual({
    opportunityIds: ['lot-1', 'lot-2'],
  });
  expect(
    parseLotMoveRequest({ opportunityIds: ['lot-1'], reason: ' Edital novo ', to: 'diligence' }),
  ).toStrictEqual({ opportunityIds: ['lot-1'], reason: 'Edital novo', to: FunnelColumn.DILIGENCE });
  expect(problemsOf(() => parseLotSelectionRequest({ opportunityIds: [] }))).toStrictEqual([
    SelectionProblem.SELECTION,
  ]);
  expect(
    problemsOf(() => parseLotSelectionRequest({ opportunityIds: ['lot-1', ' lot-1'] })),
  ).toStrictEqual([SelectionProblem.SELECTION]);
  expect(
    problemsOf(() => parseLotMoveRequest({ opportunityIds: ['lot-1'], to: 'nowhere' })),
  ).toStrictEqual(['column']);
});
