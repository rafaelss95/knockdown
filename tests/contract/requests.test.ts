import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { carriedProblems } from '#source/contract/carried-problems';
import { allEndpoints, endpoints, HttpMethod } from '#source/contract/endpoints';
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
import { partnersGroupName } from '#tests/support/fake';

const BODY_PROBLEM = 'request-body';
const FILE_PROBLEM = 'request-file';
const FILE_TEXT = 'gzip';

function problemsOf(read: () => unknown): readonly string[] | null {
  try {
    read();
  } catch (error) {
    return carriedProblems(error);
  }
  return [];
}

test('gives every JSON endpoint the parser the Worker and the client share', () => {
  const posted = allEndpoints().filter((endpoint) => endpoint.method === HttpMethod.POST);
  const unparsed = posted.filter((endpoint) => endpoint.request == null).map((each) => each.path);
  expect(unparsed.toSorted()).toEqual([endpoints.finishImport.path, endpoints.sendListPart.path]);
  const parsedReads = allEndpoints().filter(
    (endpoint) => endpoint.method === HttpMethod.GET && endpoint.request != null,
  );
  expect(parsedReads).toEqual([]);
  expect(endpoints.createGroup.request?.(requestParsers)).toBe(parseNewGroupRequest);
  expect(endpoints.renameMe.request?.(requestParsers)).toBe(parseDisplayNameRequest);
});

test('reads typed requests and trims their texts', () => {
  expect(parseNewGroupRequest({ name: `  ${partnersGroupName}  ` })).toEqual({
    name: partnersGroupName,
  });
  expect(parseDisplayNameRequest({ displayName: ' Ana ' })).toEqual({ displayName: 'Ana' });
  expect(parseListingReadingRequest({ link: ' https://x ', text: '' })).toEqual({
    link: 'https://x',
    text: '',
  });
  expect(parseMoveRequest({ reason: 'ok', to: FunnelColumn.IN_ANALYSIS })).toEqual({
    reason: 'ok',
    to: FunnelColumn.IN_ANALYSIS,
  });
  expect(
    parseVoteRequest({ choice: VoteChoice.FOR, subject: DecisionSubject.ENTER_AUCTION }),
  ).toEqual({ choice: VoteChoice.FOR, subject: DecisionSubject.ENTER_AUCTION });
  expect(parseEmptyRequest({})).toEqual({});
  const bytes = new TextEncoder().encode(FILE_TEXT);
  expect(parseFileRequest(bytes)).toEqual(bytes);
});

test('refuses bodies of the wrong shape with the problems the API answers', () => {
  expect(problemsOf(() => parseNewGroupRequest(null))).toEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest([]))).toEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseNewGroupRequest({ name: 7 }))).toEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseEmptyRequest('x'))).toEqual([BODY_PROBLEM]);
  expect(problemsOf(() => parseFileRequest({}))).toEqual([FILE_PROBLEM]);
  expect(problemsOf(() => parseMoveRequest({ to: 'nowhere' }))).toEqual(['column']);
  expect(problemsOf(() => parseVoteRequest({ choice: VoteChoice.FOR }))).toEqual(['vote']);
  const debt = {
    kind: DebtKind.CONDOMINIUM,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.OPEN,
  };
  expect(problemsOf(() => parseDebtRequest({ ...debt, kind: 'unknown-kind' }))).toEqual([
    'debt',
    DebtProblem.AMOUNTS,
  ]);
  expect(problemsOf(() => parseDebtRequest(debt))).toEqual([DebtProblem.AMOUNTS]);
  expect(carriedProblems(new Error('x'))).toBeNull();
  expect(carriedProblems(new ValidationError([DebtProblem.AMOUNTS]))).toEqual([
    DebtProblem.AMOUNTS,
  ]);
});

test('reads a selection of lots and a column for them before anything is sent', () => {
  expect(parseLotSelectionRequest({ opportunityIds: [' lot-1 ', 'lot-2'] })).toEqual({
    opportunityIds: ['lot-1', 'lot-2'],
  });
  expect(
    parseLotMoveRequest({ opportunityIds: ['lot-1'], reason: ' Edital novo ', to: 'diligence' }),
  ).toEqual({ opportunityIds: ['lot-1'], reason: 'Edital novo', to: FunnelColumn.DILIGENCE });
  expect(() => parseLotSelectionRequest({ opportunityIds: [] })).toThrow(
    new ValidationError([SelectionProblem.SELECTION]),
  );
  expect(() => parseLotSelectionRequest({ opportunityIds: ['lot-1', ' lot-1'] })).toThrow(
    new ValidationError([SelectionProblem.SELECTION]),
  );
  expect(() => parseLotMoveRequest({ opportunityIds: ['lot-1'], to: 'nowhere' })).toThrow(
    new ValidationError(['column']),
  );
});
