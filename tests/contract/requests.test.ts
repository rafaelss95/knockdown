import { expect, test } from 'vitest';
import { ValidationError } from '#source/application/validation-error';
import { allEndpoints, endpoints, HttpMethod } from '#source/contract/endpoints';
import { carriedProblems } from '#source/contract/request-body';
import {
  parseClassifyRequest,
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
import { SelectionProblem } from '#source/domain/lot-selection';
import { PipelineColumn } from '#source/domain/pipeline';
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
  const unparsed = posted.filter((endpoint) => endpoint.parse == null).map((each) => each.path);
  expect(unparsed.toSorted()).toEqual([endpoints.finishImport.path, endpoints.sendListPart.path]);
  const parsedReads = allEndpoints().filter(
    (endpoint) => endpoint.method === HttpMethod.GET && endpoint.parse != null,
  );
  expect(parsedReads).toEqual([]);
  expect(endpoints.createGroup.parse).toBe(parseNewGroupRequest);
  expect(endpoints.renameMe.parse).toBe(parseDisplayNameRequest);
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
  expect(parseMoveRequest({ reason: 'ok', to: PipelineColumn.IN_ANALYSIS })).toEqual({
    reason: 'ok',
    to: PipelineColumn.IN_ANALYSIS,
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
  expect(problemsOf(() => parseDebtRequest({ ...debt, kind: 'unknown-kind' }))).toEqual(['debt']);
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
    parseClassifyRequest({ opportunityIds: ['lot-1'], reason: ' Edital novo ', to: 'diligence' }),
  ).toEqual({ opportunityIds: ['lot-1'], reason: 'Edital novo', to: PipelineColumn.DILIGENCE });
  expect(() => parseLotSelectionRequest({ opportunityIds: [] })).toThrow(
    new ValidationError([SelectionProblem.SELECTION]),
  );
  expect(() => parseLotSelectionRequest({ opportunityIds: ['lot-1', ' lot-1'] })).toThrow(
    new ValidationError([SelectionProblem.SELECTION]),
  );
  expect(() => parseClassifyRequest({ opportunityIds: ['lot-1'], to: 'nowhere' })).toThrow(
    new ValidationError(['column']),
  );
});
