import { ValidationError } from '#source/application/validation-error';
import { bodyOf } from '#source/contract/request-body';

export {
  parseBidProgressStatusRequest,
  parseBidRequest,
  parseLotMoveRequest,
  parseLotSelectionRequest,
  parseMoveRequest,
  parseRuleRequest,
  parseShareModeRequest,
  parseVoteRequest,
} from '#source/contract/decision-requests';
export {
  parseChecklistRequest,
  parseComparableRequest,
  parseDebtRequest,
  parseDocumentsRequest,
  parseFieldRequest,
  parseNewLotRequest,
  parseRecordReadingRequest,
  parseReviewRequest,
  parseSaleTermsRequest,
} from '#source/contract/lot-requests';
export {
  parseAccountDeletionRequest,
  parseDisplayNameRequest,
  parseListingReadingRequest,
  parseListSearchRequest,
  parseMemberRequest,
  parseNewGroupRequest,
  parseRoleRequest,
  parseSearchRequest,
} from '#source/contract/people-requests';
export {
  parseAssumptionsRequest,
  parseCostLineRequest,
  parseDealMemberRequest,
  parseDealTermsRequest,
  parseGroupSimulationRequest,
  parseScenarioRequest,
} from '#source/contract/plan-requests';

const FILE_PROBLEM = 'request-file';

export function parseEmptyRequest(value: unknown): EmptyRequest {
  bodyOf(value);
  return {};
}

export function parseFileRequest(value: unknown): FileRequest {
  if (!(value instanceof Uint8Array)) {
    throw new ValidationError([FILE_PROBLEM]);
  }
  return new Uint8Array(value);
}

export type EmptyRequest = Readonly<Record<string, never>>;

export type FileRequest = Uint8Array<ArrayBuffer>;
