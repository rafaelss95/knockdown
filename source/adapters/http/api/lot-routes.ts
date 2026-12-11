import type { ApiContext, ApiHandler } from '#source/adapters/http/api/api-context';
import type { Route } from '#source/adapters/http/router';
import type {
  ArchivedLotsView,
  DossierView,
  GroupSimulationView,
  LotPageView,
  SimulationView,
} from '#source/contract/api';
import { parameter } from '#source/adapters/http/api/api-context';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { costsCsvResponse } from '#source/adapters/http/costs-csv';
import { jsonResponse, photoResponse } from '#source/adapters/http/responses';
import { route } from '#source/adapters/http/router';
import { changeBidStatus, editBid, recordBid, undoBid } from '#source/application/bids';
import {
  addComparable,
  removeComparable,
  useComparablePrice,
} from '#source/application/comparables';
import { joinDeal, setDealTerms, setShareMode, updateDealMember } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { simulateGroup } from '#source/application/group-simulation';
import { restoreLot } from '#source/application/lot-archive';
import { recordLotField } from '#source/application/lot-fields';
import { lotPhoto } from '#source/application/lot-photos';
import { editLot, updateDocuments } from '#source/application/opportunities';
import {
  moveCard,
  resumeAutomaticMoves,
  undoAutomaticMove,
} from '#source/application/pipeline-moves';
import { saveRecordReading } from '#source/application/record-reading';
import { saveSaleTerms } from '#source/application/sale-terms';
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
  showLot,
} from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { castVote } from '#source/application/votes';
import { endpoints } from '#source/contract/endpoints';
import {
  parseBidRequest,
  parseBidStatusRequest,
  parseChecklistRequest,
  parseComparableRequest,
  parseCostLineRequest,
  parseDealMemberRequest,
  parseDealTermsRequest,
  parseDebtRequest,
  parseDocumentsRequest,
  parseFieldRequest,
  parseGroupSimulationRequest,
  parseMoveRequest,
  parseNewLotRequest,
  parseRecordReadingRequest,
  parseReviewRequest,
  parseSaleTermsRequest,
  parseScenarioRequest,
  parseShareModeRequest,
  parseVoteRequest,
} from '#source/contract/requests';

const routes: readonly Route<ApiHandler>[] = [
  route(endpoints.lot, lot),
  route(endpoints.simulateBid, simulation),
  route(endpoints.dossier, dossier),
  route(endpoints.costsCsv, costsCsv),
  route(endpoints.lotPhoto, photo),
  route(endpoints.simulateGroup, groupSimulation),
  route(endpoints.saveScenario, scenario),
  route(endpoints.addCostLine, addCostLine),
  route(endpoints.editCostLine, editCostLine),
  route(endpoints.removeCostLine, deleteCostLine),
  route(endpoints.saveDocuments, documents),
  route(endpoints.answerChecklist, checklist),
  route(endpoints.recordComparable, comparable),
  route(endpoints.adoptComparablePrice, comparablePrice),
  route(endpoints.removeComparable, comparableRemoval),
  route(endpoints.recordDebt, debt),
  route(endpoints.removeDebt, debtRemoval),
  route(endpoints.recordField, field),
  route(endpoints.saveSaleTerms, saleTerms),
  route(endpoints.saveRecordReading, recordReading),
  route(endpoints.recordReview, review),
  route(endpoints.castVote, vote),
  route(endpoints.editLot, edit),
  route(endpoints.moveCard, move),
  route(endpoints.restoreLot, restore),
  route(endpoints.undoMove, undoMove),
  route(endpoints.resumeMoves, resumeMoves),
  route(endpoints.joinDeal, join),
  route(endpoints.updateDealMember, dealMember),
  route(endpoints.chooseShareMode, shareMode),
  route(endpoints.saveDealTerms, dealTerms),
  route(endpoints.placeBid, bid),
  route(endpoints.changeBidStatus, bidStatus),
  route(endpoints.undoBid, bidUndo),
  route(endpoints.editBid, bidEdit),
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

async function photo(context: ApiContext): Promise<Response> {
  const index = Number(parameter(context, 'index'));
  return photoResponse(
    await lotPhoto(
      context.ports,
      context.actor,
      parameter(context, 'opportunityId'),
      Number.isSafeInteger(index) && index >= 0 ? index : -1,
    ),
  );
}

async function groupSimulation(context: ApiContext): Promise<Response> {
  const request = parseGroupSimulationRequest(await jsonValue(context.request));
  const view: GroupSimulationView = await simulateGroup(
    context.ports,
    context.actor,
    parameter(context, 'opportunityId'),
    request,
  );
  return jsonResponse(view);
}

async function scenario(context: ApiContext): Promise<Response> {
  const request = parseScenarioRequest(await jsonValue(context.request));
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
  const request = parseCostLineRequest(await jsonValue(context.request));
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
  const request = parseDocumentsRequest(await jsonValue(context.request));
  await updateDocuments(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function checklist(context: ApiContext): Promise<Response> {
  const request = parseChecklistRequest(await jsonValue(context.request));
  await answerChecklistItem(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function comparable(context: ApiContext): Promise<Response> {
  const request = parseComparableRequest(await jsonValue(context.request));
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
  const request = parseDebtRequest(await jsonValue(context.request));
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
  const request = parseFieldRequest(await jsonValue(context.request));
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
  const request = parseSaleTermsRequest(await jsonValue(context.request));
  await saveSaleTerms(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function recordReading(context: ApiContext): Promise<Response> {
  const request = parseRecordReadingRequest(await jsonValue(context.request));
  await saveRecordReading(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function review(context: ApiContext): Promise<Response> {
  const request = parseReviewRequest(await jsonValue(context.request));
  await recordReview(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function vote(context: ApiContext): Promise<Response> {
  const request = parseVoteRequest(await jsonValue(context.request));
  await castVote(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.subject,
    request.choice,
  );
  return jsonResponse(await lotView(context, null));
}

async function edit(context: ApiContext): Promise<Response> {
  const request = parseNewLotRequest(await jsonValue(context.request));
  await editLot(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function move(context: ApiContext): Promise<Response> {
  const request = parseMoveRequest(await jsonValue(context.request));
  await moveCard(
    context.ports,
    context.actor,
    opportunityIdOf(context),
    request.to,
    request.reason,
  );
  return jsonResponse(await lotView(context, null));
}

async function restore(context: ApiContext): Promise<Response> {
  const view: ArchivedLotsView = {
    lots: await restoreLot(context.ports, context.actor, opportunityIdOf(context)),
  };
  return jsonResponse(view);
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
  const request = parseDealMemberRequest(await jsonValue(context.request));
  await updateDealMember(context.ports, context.actor, opportunityIdOf(context), {
    ...request,
    personId: parameter(context, 'personId'),
  });
  return jsonResponse(await lotView(context, null));
}

async function shareMode(context: ApiContext): Promise<Response> {
  const request = parseShareModeRequest(await jsonValue(context.request));
  await setShareMode(context.ports, context.actor, opportunityIdOf(context), request.shareMode);
  return jsonResponse(await lotView(context, null));
}

async function dealTerms(context: ApiContext): Promise<Response> {
  const request = parseDealTermsRequest(await jsonValue(context.request));
  await setDealTerms(context.ports, context.actor, opportunityIdOf(context), request);
  return jsonResponse(await lotView(context, null));
}

async function bid(context: ApiContext): Promise<Response> {
  const request = parseBidRequest(await jsonValue(context.request));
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
  const request = parseBidStatusRequest(await jsonValue(context.request));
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
  const request = parseBidRequest(await jsonValue(context.request));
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
