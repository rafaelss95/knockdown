import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context.ts';
import type { JsonBody } from '#source/adapters/http/api/json-body.ts';
import type { Route } from '#source/adapters/http/router.ts';
import type {
  BidRequest,
  BidStatusRequest,
  ChecklistRequest,
  ComparableRequest,
  CostLineRequest,
  DealMemberRequest,
  DealTermsRequest,
  DebtRequest,
  DocumentsRequest,
  DossierView,
  FieldRequest,
  GroupSimulationRequest,
  GroupSimulationView,
  LotPageView,
  MoveRequest,
  ReviewRequest,
  RecordReadingRequest,
  SaleTermsRequest,
  ScenarioRequest,
  ShareModeRequest,
  SimulationView,
  VoteRequest,
} from '#source/contract/api.ts';
import type { Evidence } from '#source/domain/evidence.ts';
import type { LotFieldValue } from '#source/domain/lot.ts';
import type { AuctionStage } from '#source/domain/sale-terms.ts';
import { parameter } from '#source/adapters/http/api/api-context.ts';
import {
  bodyBoolean,
  bodyEnum,
  bodyEnums,
  bodyInteger,
  bodyIntegers,
  bodyObject,
  bodyObjects,
  bodyText,
  jsonBody,
} from '#source/adapters/http/api/json-body.ts';
import { costsCsvResponse } from '#source/adapters/http/costs-csv.ts';
import { jsonResponse } from '#source/adapters/http/responses.ts';
import { HttpMethod } from '#source/adapters/http/router.ts';
import { changeBidStatus, editBid, recordBid, undoBid } from '#source/application/bids.ts';
import {
  moveCard,
  resumeAutomaticMoves,
  undoAutomaticMove,
} from '#source/application/board-moves.ts';
import {
  addComparable,
  removeComparable,
  useComparablePrice,
} from '#source/application/comparables.ts';
import {
  joinDeal,
  setDealTerms,
  setShareMode,
  updateDealMember,
} from '#source/application/deal.ts';
import { recordDebt, removeDebt } from '#source/application/debts.ts';
import { answerChecklistItem, recordReview } from '#source/application/diligence.ts';
import { simulateGroup } from '#source/application/group-simulation.ts';
import { recordLotField } from '#source/application/lot-fields.ts';
import { updateDocuments } from '#source/application/opportunities.ts';
import { saveRecordReading } from '#source/application/record-reading.ts';
import { saveSaleTerms } from '#source/application/sale-terms.ts';
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
  showLot,
} from '#source/application/scenario-editing.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { castVote } from '#source/application/votes.ts';
import { BidStatus, PaymentMethod } from '#source/domain/bid.ts';
import { BoardColumn } from '#source/domain/board.ts';
import { ComparableReach } from '#source/domain/comparable.ts';
import { CostGroup, CostLineKind, CostTiming, isRateKind } from '#source/domain/cost-line.ts';
import { DebtKind, DebtPayer, DebtProblem, DebtStatus } from '#source/domain/debt.ts';
import { DecisionSubject, VoteChoice } from '#source/domain/decision.ts';
import { ChecklistItem, ChecklistStatus, SaleType } from '#source/domain/diligence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group.ts';
import { FieldProblem } from '#source/domain/lot-evidence.ts';
import { LotField } from '#source/domain/lot.ts';
import { NoticeKind, RecordFlag, SaleObject } from '#source/domain/record-reading.ts';
import { allReviewSubjects, Profession } from '#source/domain/review.ts';
import { Acceptance, Occupancy } from '#source/domain/sale-terms.ts';

const LOT_PATH = '/api/opportunities/:opportunityId';
const routes: readonly Route<ApiHandler>[] = [
  { handler: lot, method: HttpMethod.GET, pattern: LOT_PATH },
  { handler: simulation, method: HttpMethod.GET, pattern: `${LOT_PATH}/simulation` },
  { handler: dossier, method: HttpMethod.GET, pattern: `${LOT_PATH}/dossier` },
  { handler: costsCsv, method: HttpMethod.GET, pattern: `${LOT_PATH}/costs.csv` },
  { handler: groupSimulation, method: HttpMethod.POST, pattern: `${LOT_PATH}/group-simulation` },
  { handler: scenario, method: HttpMethod.POST, pattern: `${LOT_PATH}/scenario` },
  { handler: addCostLine, method: HttpMethod.POST, pattern: `${LOT_PATH}/cost-lines` },
  { handler: editCostLine, method: HttpMethod.POST, pattern: `${LOT_PATH}/cost-lines/:lineId` },
  {
    handler: deleteCostLine,
    method: HttpMethod.POST,
    pattern: `${LOT_PATH}/cost-lines/:lineId/remove`,
  },
  { handler: documents, method: HttpMethod.POST, pattern: `${LOT_PATH}/documents` },
  { handler: checklist, method: HttpMethod.POST, pattern: `${LOT_PATH}/checklist` },
  { handler: comparable, method: HttpMethod.POST, pattern: `${LOT_PATH}/comparables` },
  {
    handler: comparablePrice,
    method: HttpMethod.POST,
    pattern: `${LOT_PATH}/comparables/sale-price`,
  },
  {
    handler: comparableRemoval,
    method: HttpMethod.POST,
    pattern: `${LOT_PATH}/comparables/:comparableId/remove`,
  },
  { handler: debt, method: HttpMethod.POST, pattern: `${LOT_PATH}/debts` },
  { handler: debtRemoval, method: HttpMethod.POST, pattern: `${LOT_PATH}/debts/:debtId/remove` },
  { handler: field, method: HttpMethod.POST, pattern: `${LOT_PATH}/fields` },
  { handler: saleTerms, method: HttpMethod.POST, pattern: `${LOT_PATH}/sale-terms` },
  { handler: recordReading, method: HttpMethod.POST, pattern: `${LOT_PATH}/record-reading` },
  { handler: review, method: HttpMethod.POST, pattern: `${LOT_PATH}/reviews` },
  { handler: vote, method: HttpMethod.POST, pattern: `${LOT_PATH}/votes` },
  { handler: move, method: HttpMethod.POST, pattern: `${LOT_PATH}/move` },
  { handler: undoMove, method: HttpMethod.POST, pattern: `${LOT_PATH}/move/undo` },
  { handler: resumeMoves, method: HttpMethod.POST, pattern: `${LOT_PATH}/move/resume` },
  { handler: join, method: HttpMethod.POST, pattern: `${LOT_PATH}/deal/join` },
  {
    handler: dealMember,
    method: HttpMethod.POST,
    pattern: `${LOT_PATH}/deal/members/:personId`,
  },
  { handler: shareMode, method: HttpMethod.POST, pattern: `${LOT_PATH}/deal/share-mode` },
  { handler: dealTerms, method: HttpMethod.POST, pattern: `${LOT_PATH}/deal/terms` },
  { handler: bid, method: HttpMethod.POST, pattern: `${LOT_PATH}/bids` },
  { handler: bidStatus, method: HttpMethod.POST, pattern: `${LOT_PATH}/bids/:bidId/status` },
  { handler: bidUndo, method: HttpMethod.POST, pattern: `${LOT_PATH}/bids/:bidId/undo` },
  { handler: bidEdit, method: HttpMethod.POST, pattern: `${LOT_PATH}/bids/:bidId` },
];

export function lotRoutes(): readonly Route<ApiHandler>[] {
  return routes;
}

async function lot(context: ApiContext): Promise<Response> {
  return jsonResponse(await lotView(context, requestedBid(context)));
}

async function simulation(context: ApiContext): Promise<Response> {
  const view = await lotView(context, requestedBid(context));
  const simulated: SimulationView = { analysis: view.analysis };
  return jsonResponse(simulated);
}

async function dossier(context: ApiContext): Promise<Response> {
  const view: DossierView = {
    generatedAt: context.ports.clock(),
    generatedBy: context.actor.displayName,
    lot: await lotView(context, null),
  };
  return jsonResponse(view);
}

async function costsCsv(context: ApiContext): Promise<Response> {
  return costsCsvResponse(await lotView(context, null));
}

async function groupSimulation(context: ApiContext): Promise<Response> {
  const request = groupSimulationFrom(await jsonBody(context.request));
  const view: GroupSimulationView = await simulateGroup(
    context.ports,
    context.actor,
    parameter(context, 'opportunityId'),
    request,
  );
  return jsonResponse(view);
}

async function scenario(context: ApiContext): Promise<Response> {
  const request = scenarioFrom(await jsonBody(context.request));
  await saveScenarioInputs(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function addCostLine(context: ApiContext): Promise<Response> {
  return storeCostLine(context, null);
}

async function editCostLine(context: ApiContext): Promise<Response> {
  return storeCostLine(context, parameter(context, 'lineId'));
}

async function storeCostLine(context: ApiContext, lineId: string | null): Promise<Response> {
  const request = costLineFrom(await jsonBody(context.request));
  await saveCostLine(context.ports, context.actor, opportunityIdOf(context), request, lineId);
  return jsonResponse(await lotView(context, null));
}

async function deleteCostLine(context: ApiContext): Promise<Response> {
  await removeCostLine(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'lineId'),
  );
  return jsonResponse(await lotView(context, null));
}

async function documents(context: ApiContext): Promise<Response> {
  const request = documentsFrom(await jsonBody(context.request));
  await updateDocuments(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function checklist(context: ApiContext): Promise<Response> {
  const request = checklistFrom(await jsonBody(context.request));
  await answerChecklistItem(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function comparable(context: ApiContext): Promise<Response> {
  const request = comparableFrom(await jsonBody(context.request));
  await addComparable(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function comparablePrice(context: ApiContext): Promise<Response> {
  await useComparablePrice(context.ports, context.actor, opportunityIdOf(context));
  return jsonResponse(await lotView(context, null));
}

async function comparableRemoval(context: ApiContext): Promise<Response> {
  await removeComparable(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'comparableId'),
  );
  return jsonResponse(await lotView(context, null));
}

async function debt(context: ApiContext): Promise<Response> {
  const request = debtFrom(await jsonBody(context.request));
  await recordDebt(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function debtRemoval(context: ApiContext): Promise<Response> {
  await removeDebt(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'debtId'),
  );
  return jsonResponse(await lotView(context, null));
}

async function field(context: ApiContext): Promise<Response> {
  const request = fieldFrom(await jsonBody(context.request));
  await recordLotField(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.field,
    request.value,
    request.evidence,
  );
  return jsonResponse(await lotView(context, null));
}

async function saleTerms(context: ApiContext): Promise<Response> {
  const request = saleTermsFrom(await jsonBody(context.request));
  await saveSaleTerms(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function recordReading(context: ApiContext): Promise<Response> {
  const request = recordReadingFrom(await jsonBody(context.request));
  await saveRecordReading(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function review(context: ApiContext): Promise<Response> {
  const request = reviewFrom(await jsonBody(context.request));
  await recordReview(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function vote(context: ApiContext): Promise<Response> {
  const request = voteFrom(await jsonBody(context.request));
  await castVote(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.subject,
    request.choice,
  );
  return jsonResponse(await lotView(context, null));
}

async function move(context: ApiContext): Promise<Response> {
  const request = moveFrom(await jsonBody(context.request));
  await moveCard(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.to,
    request.reason,
  );
  return jsonResponse(await lotView(context, null));
}

async function undoMove(context: ApiContext): Promise<Response> {
  await undoAutomaticMove(context.ports, context.actor, opportunityIdOf(context));
  return jsonResponse(await lotView(context, null));
}

async function resumeMoves(context: ApiContext): Promise<Response> {
  await resumeAutomaticMoves(context.ports, context.actor, opportunityIdOf(context));
  return jsonResponse(await lotView(context, null));
}

async function join(context: ApiContext): Promise<Response> {
  await joinDeal(context.ports, context.actor, opportunityIdOf(context));
  return jsonResponse(await lotView(context, null));
}

async function dealMember(context: ApiContext): Promise<Response> {
  const request = dealMemberFrom(await jsonBody(context.request));
  await updateDealMember(context.ports, context.actor, opportunityIdOf(context), {
    ...request,
    personId: parameter(context, 'personId'),
  });
  return jsonResponse(await lotView(context, null));
}

async function shareMode(context: ApiContext): Promise<Response> {
  const request = shareModeFrom(await jsonBody(context.request));
  await setShareMode(context.ports, context.actor, opportunityIdOf(context), request.shareMode);
  return jsonResponse(await lotView(context, null));
}

async function dealTerms(context: ApiContext): Promise<Response> {
  const request = dealTermsFrom(await jsonBody(context.request));
  await setDealTerms(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function bid(context: ApiContext): Promise<Response> {
  const request = bidFrom(await jsonBody(context.request));
  await recordBid(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.amountInCents,
    request.status,
    request.terms,
  );
  return jsonResponse(await lotView(context, null));
}

async function bidStatus(context: ApiContext): Promise<Response> {
  const request = bidStatusFrom(await jsonBody(context.request));
  await changeBidStatus(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'bidId'),
    request.status,
  );
  return jsonResponse(await lotView(context, null));
}

async function bidEdit(context: ApiContext): Promise<Response> {
  const request = bidFrom(await jsonBody(context.request));
  await editBid(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'bidId'),
    {
      amountInCents: request.amountInCents,
      status: request.status,
      terms: request.terms,
    },
  );
  return jsonResponse(await lotView(context, null));
}

async function bidUndo(context: ApiContext): Promise<Response> {
  await undoBid(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    parameter(context, 'bidId'),
  );
  return jsonResponse(await lotView(context, null));
}

async function lotView(context: ApiContext, bidInCents: number | null): Promise<LotPageView> {
  return showLot(context.ports, context.actor, opportunityIdOf(context), bidInCents);
}

function opportunityIdOf(context: ApiContext): string {
  return parameter(context, 'opportunityId');
}

function requestedBid(context: ApiContext): number | null {
  const text = context.url.searchParams.get('bid');
  if (text == null) {
    return null;
  }
  const bidInCents = Number(text);
  if (!Number.isSafeInteger(bidInCents) || bidInCents < 0) {
    throw new ValidationError(['bid']);
  }
  return bidInCents;
}

function evidenceFrom(body: JsonBody, fallback: EvidenceClass): Evidence {
  return {
    evidenceClass: bodyEnum(body, 'evidenceClass', Object.values(EvidenceClass)) ?? fallback,
    source: bodyText(body, 'source'),
  };
}

function scenarioFrom(body: JsonBody): ScenarioRequest {
  return {
    monthsToSale: bodyInteger(body, 'monthsToSale'),
    plannedBidInCents: bodyInteger(body, 'plannedBidInCents'),
    salePriceEvidence: evidenceFrom(bodyObject(body, 'salePriceEvidence'), EvidenceClass.MISSING),
    salePriceInCents: bodyInteger(body, 'salePriceInCents'),
    targetProfitInCents: bodyInteger(body, 'targetProfitInCents') ?? 0,
  };
}

function costLineFrom(body: JsonBody): CostLineRequest {
  const kind = bodyEnum(body, 'kind', Object.values(CostLineKind)) ?? CostLineKind.FIXED;
  return {
    amountInCents: isRateKind(kind) ? null : bodyInteger(body, 'amountInCents'),
    evidence: evidenceFrom(bodyObject(body, 'evidence'), EvidenceClass.HYPOTHESIS),
    group: bodyEnum(body, 'group', Object.values(CostGroup)) ?? CostGroup.ACQUISITION,
    isItemized: bodyBoolean(body, 'isItemized'),
    kind,
    label: bodyText(body, 'label'),
    rateInBasisPoints: isRateKind(kind) ? bodyInteger(body, 'rateInBasisPoints') : null,
    timing: bodyEnum(body, 'timing', Object.values(CostTiming)) ?? CostTiming.BEFORE_SALE,
  };
}

function documentsFrom(body: JsonBody): DocumentsRequest {
  return {
    noticeLink: bodyText(body, 'noticeLink'),
    propertyRecordLink: bodyText(body, 'propertyRecordLink'),
    sourceLink: bodyText(body, 'sourceLink'),
  };
}

function checklistFrom(body: JsonBody): ChecklistRequest {
  const item = bodyEnum(body, 'item', Object.values(ChecklistItem));
  const status = bodyEnum(body, 'status', Object.values(ChecklistStatus));
  if (item == null || status == null) {
    throw new ValidationError(['checklist']);
  }
  return { item, note: bodyText(body, 'note'), source: bodyText(body, 'source'), status };
}

function comparableFrom(body: JsonBody): ComparableRequest {
  const reach = bodyEnum(body, 'reach', Object.values(ComparableReach));
  if (reach == null) {
    throw new ValidationError(['comparable']);
  }
  return {
    areaInSquareDecimeters: bodyInteger(body, 'areaInSquareDecimeters') ?? 0,
    link: bodyText(body, 'link'),
    observedOn: bodyText(body, 'observedOn'),
    priceInCents: bodyInteger(body, 'priceInCents') ?? 0,
    reach,
  };
}

function debtFrom(body: JsonBody): DebtRequest {
  const kind = bodyEnum(body, 'kind', Object.values(DebtKind));
  const status = bodyEnum(body, 'status', Object.values(DebtStatus));
  const payer = bodyEnum(body, 'payer', Object.values(DebtPayer));
  if (kind == null || status == null || payer == null) {
    throw new ValidationError(['debt']);
  }
  const principalInCents = bodyInteger(body, 'principalInCents');
  if (principalInCents == null) {
    throw new ValidationError([DebtProblem.AMOUNTS]);
  }
  return {
    description: bodyText(body, 'description'),
    fineInCents: bodyInteger(body, 'fineInCents') ?? 0,
    interestInCents: bodyInteger(body, 'interestInCents') ?? 0,
    kind,
    payer,
    principalInCents,
    referenceDate: bodyText(body, 'referenceDate'),
    source: bodyText(body, 'source'),
    status,
    year: bodyInteger(body, 'year'),
  };
}

function fieldFrom(body: JsonBody): FieldRequest {
  const lotField = bodyEnum(body, 'field', Object.values(LotField));
  const evidenceBody = bodyObject(body, 'evidence');
  const evidenceClass = bodyEnum(evidenceBody, 'evidenceClass', Object.values(EvidenceClass));
  if (lotField == null || evidenceClass == null) {
    throw new ValidationError(['field']);
  }
  return {
    evidence: { evidenceClass, source: bodyText(evidenceBody, 'source') },
    field: lotField,
    value: fieldValueFrom(lotField, body.get('value') ?? null),
  };
}

function fieldValueFrom(lotField: LotField, value: unknown): LotFieldValue {
  if (value == null) {
    return null;
  }
  if (lotField === LotField.SALE_TYPE) {
    const saleType = Object.values(SaleType).find((member) => member === value) ?? null;
    if (saleType == null) {
      throw new ValidationError([FieldProblem.VALUE_KIND]);
    }
    return saleType;
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

function recordReadingFrom(body: JsonBody): RecordReadingRequest {
  const saleObject = bodyEnum(body, 'saleObject', Object.values(SaleObject));
  const notified = body.get('isMortgageCreditorNotified') ?? null;
  const debtorNotified = body.get('isDebtorNotified') ?? null;
  const datesNotified = body.get('isDebtorToldOfDates') ?? null;
  const appraisalDate = bodyText(body, 'appraisalDate');
  const answers = [notified, debtorNotified, datesNotified];
  if (
    saleObject == null ||
    answers.some((answer) => answer != null && typeof answer !== 'boolean')
  ) {
    throw new ValidationError(['record-reading']);
  }
  return {
    appraisalDate: appraisalDate.length === 0 ? null : appraisalDate,
    attachmentCount: bodyInteger(body, 'attachmentCount') ?? 0,
    contractBalanceInCents: bodyInteger(body, 'contractBalanceInCents'),
    flags: bodyEnums(body, 'flags', Object.values(RecordFlag)),
    isDebtorNotified: typeof debtorNotified === 'boolean' ? debtorNotified : null,
    isDebtorToldOfDates: typeof datesNotified === 'boolean' ? datesNotified : null,
    isMortgageCreditorNotified: typeof notified === 'boolean' ? notified : null,
    noticeKind: bodyEnum(body, 'noticeKind', Object.values(NoticeKind)),
    saleObject,
    source: bodyText(body, 'source'),
  };
}

function saleTermsFrom(body: JsonBody): SaleTermsRequest {
  const financingAcceptance = bodyEnum(body, 'financingAcceptance', Object.values(Acceptance));
  const fgtsAcceptance = bodyEnum(body, 'fgtsAcceptance', Object.values(Acceptance));
  const occupancy = bodyEnum(body, 'occupancy', Object.values(Occupancy));
  if (financingAcceptance == null || fgtsAcceptance == null || occupancy == null) {
    throw new ValidationError(['sale-terms']);
  }
  return {
    auctioneer: bodyText(body, 'auctioneer'),
    commissionRule: bodyText(body, 'commissionRule'),
    declaredDebts: bodyText(body, 'declaredDebts'),
    fgtsAcceptance,
    financingAcceptance,
    occupancy,
    paymentRules: bodyText(body, 'paymentRules'),
    source: bodyText(body, 'source'),
    stages: stagesFrom(body),
  };
}

function stagesFrom(body: JsonBody): AuctionStage[] {
  const stages: AuctionStage[] = [];
  for (const stage of bodyObjects(body, 'stages')) {
    const startsOn = bodyText(stage, 'startsOn');
    if (startsOn.length === 0) {
      continue;
    }
    const startsAt = bodyText(stage, 'startsAt');
    stages.push({
      minimumPriceInCents: bodyInteger(stage, 'minimumPriceInCents'),
      startsAt: startsAt.length === 0 ? null : startsAt,
      startsOn,
    });
  }
  return stages;
}

function reviewFrom(body: JsonBody): ReviewRequest {
  const profession = bodyEnum(body, 'profession', Object.values(Profession));
  if (profession == null) {
    throw new ValidationError(['profession']);
  }
  const subjects = bodyEnums(body, 'subjects', allReviewSubjects());
  return {
    profession,
    professionalName: bodyText(body, 'professionalName'),
    registrationNumber: bodyText(body, 'registrationNumber'),
    reviewedOn: bodyText(body, 'reviewedOn'),
    scope: bodyText(body, 'scope'),
    subjects,
  };
}

function voteFrom(body: JsonBody): VoteRequest {
  const subject = bodyEnum(body, 'subject', Object.values(DecisionSubject));
  const choice = bodyEnum(body, 'choice', Object.values(VoteChoice));
  if (subject == null || choice == null) {
    throw new ValidationError(['vote']);
  }
  return { choice, subject };
}

function moveFrom(body: JsonBody): MoveRequest {
  const to = bodyEnum(body, 'to', Object.values(BoardColumn));
  if (to == null) {
    throw new ValidationError(['column']);
  }
  return { reason: bodyText(body, 'reason'), to };
}

function dealMemberFrom(body: JsonBody): DealMemberRequest {
  return {
    maximumContributionInCents: bodyInteger(body, 'maximumContributionInCents'),
    role: bodyEnum(body, 'role', Object.values(MemberRole)) ?? MemberRole.MEMBER,
    typedShareInBasisPoints: bodyInteger(body, 'typedShareInBasisPoints'),
  };
}

function shareModeFrom(body: JsonBody): ShareModeRequest {
  const mode = bodyEnum(body, 'shareMode', Object.values(ShareMode));
  if (mode == null) {
    throw new ValidationError(['share-mode']);
  }
  return { shareMode: mode };
}

function dealTermsFrom(body: JsonBody): DealTermsRequest {
  return {
    exitRule: bodyText(body, 'exitRule'),
    purchaseStructure: bodyEnum(body, 'purchaseStructure', Object.values(PurchaseStructure)),
  };
}

function bidFrom(body: JsonBody): BidRequest {
  const amountInCents = bodyInteger(body, 'amountInCents');
  const status = bodyEnum(body, 'status', Object.values(BidStatus));
  if (amountInCents == null || status == null) {
    throw new ValidationError(['bid']);
  }
  const isConfirmed = bodyBoolean(body, 'isConfirmed');
  if (status === BidStatus.PLACED && !isConfirmed) {
    throw new ValidationError(['bid-confirmation']);
  }
  const terms = bodyObject(body, 'terms');
  return {
    amountInCents,
    isConfirmed,
    status,
    terms: {
      depositInCents: bodyInteger(terms, 'depositInCents'),
      paymentMethod: bodyEnum(terms, 'paymentMethod', Object.values(PaymentMethod)),
      stageNumber: bodyInteger(terms, 'stageNumber'),
    },
  };
}

function bidStatusFrom(body: JsonBody): BidStatusRequest {
  const status = bodyEnum(body, 'status', Object.values(BidStatus));
  if (status == null) {
    throw new ValidationError(['status']);
  }
  return { status };
}

function groupSimulationFrom(body: JsonBody): GroupSimulationRequest {
  const shareModeValue = bodyEnum(body, 'shareMode', Object.values(ShareMode));
  if (shareModeValue == null) {
    throw new ValidationError(['share-mode']);
  }
  const contributions = bodyIntegers(body, 'contributionsInCents');
  const contributionsInCents: number[] = [];
  for (const contribution of contributions) {
    if (contribution == null) {
      throw new ValidationError(['contributions']);
    }
    contributionsInCents.push(contribution);
  }
  return {
    contributionsInCents,
    shareMode: shareModeValue,
    typedSharesInBasisPoints: bodyIntegers(body, 'typedSharesInBasisPoints'),
  };
}
