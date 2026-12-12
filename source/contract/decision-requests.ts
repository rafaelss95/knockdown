import { nullish, object } from 'valibot';
import type {
  BidProgressStatusRequest,
  BidRequest,
  LotMoveRequest,
  LotSelectionRequest,
  MoveRequest,
  RuleRequest,
  ShareModeRequest,
  VoteRequest,
} from '#source/contract/api';
import type { RequestReader } from '#source/contract/request-fields';
import { ValidationError } from '#source/application/validation-error';
import {
  BODY_PROBLEM,
  checkField,
  enumField,
  listField,
  numberField,
  optionalEnumField,
  optionalNumberField,
  requestReader,
  textField,
} from '#source/contract/request-fields';
import { BidProblem, BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';
import { NumberKind, TextKind } from '#source/domain/field-limits';
import { FunnelColumn } from '#source/domain/funnel';
import { ShareMode } from '#source/domain/group';
import { isValidSelection, SelectionProblem } from '#source/domain/lot-selection';

const BID_PROBLEM = 'bid';
const BID_CONFIRMATION_PROBLEM = 'bid-confirmation';
const COLUMN_PROBLEM = 'column';
const RULE_PROBLEM = 'rule';
const SHARE_MODE_PROBLEM = 'share-mode';
const VOTE_PROBLEM = 'vote';
const selectionField = listField(textField(TextKind.CODE), SelectionProblem.SELECTION);
export const parseBidProgressStatusRequest: RequestReader<BidProgressStatusRequest> = requestReader(
  object({ progressStatus: enumField(BidProgressStatus, BidProblem.PROGRESS_STATUS) }),
  (fields) => fields,
);

export const parseBidRequest: RequestReader<BidRequest> = requestReader(
  object({
    amountInCents: numberField(NumberKind.AMOUNT, BID_PROBLEM),
    isConfirmed: checkField(),
    progressStatus: enumField(BidProgressStatus, BID_PROBLEM),
    terms: nullish(
      object(
        {
          depositInCents: optionalNumberField(NumberKind.AMOUNT, BidProblem.DEPOSIT),
          paymentMethod: optionalEnumField(PaymentMethod),
          stageNumber: optionalNumberField(NumberKind.COUNT, BidProblem.STAGE),
        },
        BODY_PROBLEM,
      ),
      {},
    ),
  }),
  (fields) => {
    if (fields.progressStatus === BidProgressStatus.PLACED && !fields.isConfirmed) {
      throw new ValidationError([BID_CONFIRMATION_PROBLEM]);
    }
    return fields;
  },
);

export const parseLotMoveRequest: RequestReader<LotMoveRequest> = requestReader(
  object({
    opportunityIds: selectionField,
    reason: textField(TextKind.LINE),
    to: enumField(FunnelColumn, COLUMN_PROBLEM),
  }),
  (fields) => ({ ...fields, opportunityIds: checkedSelection(fields.opportunityIds) }),
);

export const parseLotSelectionRequest: RequestReader<LotSelectionRequest> = requestReader(
  object({ opportunityIds: selectionField }),
  (fields) => ({ opportunityIds: checkedSelection(fields.opportunityIds) }),
);

export const parseMoveRequest: RequestReader<MoveRequest> = requestReader(
  object({ reason: textField(TextKind.LINE), to: enumField(FunnelColumn, COLUMN_PROBLEM) }),
  (fields) => fields,
);

export const parseRuleRequest: RequestReader<RuleRequest> = requestReader(
  object({
    rule: enumField(DecisionRule, RULE_PROBLEM),
    subject: enumField(DecisionSubject, RULE_PROBLEM),
  }),
  (fields) => fields,
);

export const parseShareModeRequest: RequestReader<ShareModeRequest> = requestReader(
  object({ shareMode: enumField(ShareMode, SHARE_MODE_PROBLEM) }),
  (fields) => fields,
);

export const parseVoteRequest: RequestReader<VoteRequest> = requestReader(
  object({
    choice: enumField(VoteChoice, VOTE_PROBLEM),
    subject: enumField(DecisionSubject, VOTE_PROBLEM),
  }),
  (fields) => fields,
);

function checkedSelection(opportunityIds: readonly string[]): readonly string[] {
  if (!isValidSelection(opportunityIds)) {
    throw new ValidationError([SelectionProblem.SELECTION]);
  }
  return opportunityIds;
}
