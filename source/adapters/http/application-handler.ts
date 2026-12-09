import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { PageFrame } from "#source/adapters/http/views/layout.ts";
import type { SimulationRow } from "#source/adapters/http/views/simulation.ts";
import type { ListFilter } from "#source/application/list-filter.ts";
import type { DealMember, Person, Ports } from "#source/application/ports.ts";
import type { BidTerms } from "#source/domain/bid.ts";
import type { CostLine } from "#source/domain/cost-line.ts";
import type { Lot, LotFieldValue } from "#source/domain/lot.ts";
import type { ReviewSubject } from "#source/domain/review.ts";
import type { AuctionStage } from "#source/domain/sale-terms.ts";
import { decodeListFile, readCaixaList, readCaixaRows } from "#source/adapters/caixa/caixa-list.ts";
import { copy, problemText } from "#source/adapters/http/copy.ts";
import {
  basisPointsToField,
  centsToField,
  centsToInput,
  parseBasisPoints,
  parseCents,
  parseWholeNumber,
} from "#source/adapters/http/format.ts";
import {
  centsOrZero,
  enumValue,
  formList,
  formText,
  formTexts,
  localPath,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
} from "#source/adapters/http/forms.ts";
import { finishedListFrom, listPartFrom, partResult } from "#source/adapters/http/list-parts.ts";
import {
  csvResponse,
  htmlResponse,
  HttpStatus,
  jsonResponse,
  redirect,
  textResponse,
} from "#source/adapters/http/responses.ts";
import { HttpMethod, matchRoute } from "#source/adapters/http/router.ts";
import { groupsBody, importBody, settingsBody } from "#source/adapters/http/views/group.ts";
import { messageBody, page, Theme } from "#source/adapters/http/views/layout.ts";
import { confirmBidBody, dossierBody, lotBody } from "#source/adapters/http/views/lot.ts";
import {
  bidsBody,
  boardBody,
  newOpportunityBody,
  opportunitiesBody,
} from "#source/adapters/http/views/opportunities.ts";
import { figures, rulerGeometry } from "#source/adapters/http/views/ruler.ts";
import { groupSimulationBody } from "#source/adapters/http/views/simulation.ts";
import { AbsentResourceError } from "#source/application/absent-resource-error.ts";
import { changeBidStatus, groupBids, recordBid, undoBid } from "#source/application/bids.ts";
import {
  activityFeed,
  moveCard,
  resumeAutomaticMoves,
  undoAutomaticMove,
} from "#source/application/board-moves.ts";
import {
  joinDeal,
  setDealTerms,
  setShareMode,
  updateDealMember,
} from "#source/application/deal.ts";
import { recordDebt, removeDebt } from "#source/application/debts.ts";
import { answerChecklistItem, recordReview } from "#source/application/diligence.ts";
import { simulateGroup } from "#source/application/group-simulation.ts";
import { filterOpportunities, pageOf } from "#source/application/list-filter.ts";
import { finishListImport, importListPart, importLots } from "#source/application/list-import.ts";
import { recordLotField } from "#source/application/lot-fields.ts";
import {
  createOpportunity,
  listOpportunities,
  updateDocuments,
} from "#source/application/opportunities.ts";
import {
  addGroupMember,
  createGroup,
  groupsOf,
  saveDecisionRule,
  saveSearch,
  showGroup,
  signIn,
} from "#source/application/people.ts";
import { groupPilotMetrics } from "#source/application/pilot.ts";
import { saveSaleTerms } from "#source/application/sale-terms.ts";
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
  showLot,
} from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { castVote } from "#source/application/votes.ts";
import { BidProblem, BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { CostGroup, CostLineKind, CostTiming, isRateKind } from "#source/domain/cost-line.ts";
import { DebtKind, DebtPayer, DebtProblem, DebtStatus } from "#source/domain/debt.ts";
import { DecisionRule, DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { ChecklistItem, ChecklistStatus, SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { MemberRole, PurchaseStructure, ShareMode } from "#source/domain/group.ts";
import { FieldProblem } from "#source/domain/lot-evidence.ts";
import { LotField, LotSource, PropertyKind } from "#source/domain/lot.ts";
import { allReviewSubjects, Profession, ReviewProblem } from "#source/domain/review.ts";
import { Acceptance, Occupancy, SaleTermsProblem } from "#source/domain/sale-terms.ts";

const THEME_COOKIE_NAME = "theme";
const THEME_PATH = "/theme";
const THEME_COOKIE_MAXIMUM_AGE_IN_SECONDS = 31_536_000;
const ACTIVITY_FEED_LENGTH = 20;
const STATE_CODE_LENGTH = 2;
const EXTRA_SIMULATION_ROW_COUNT = 2;
const formulaStarts = ["\t", "\r", "+", "-", "=", "@"] as const;
const routes = [
  { handler: home, method: HttpMethod.GET, pattern: "/" },
  { handler: groups, method: HttpMethod.GET, pattern: "/groups" },
  { handler: newGroup, method: HttpMethod.POST, pattern: "/groups" },
  { handler: opportunities, method: HttpMethod.GET, pattern: "/groups/:groupId" },
  { handler: board, method: HttpMethod.GET, pattern: "/groups/:groupId/board" },
  { handler: bids, method: HttpMethod.GET, pattern: "/groups/:groupId/bids" },
  { handler: settings, method: HttpMethod.GET, pattern: "/groups/:groupId/settings" },
  { handler: newMember, method: HttpMethod.POST, pattern: "/groups/:groupId/members" },
  { handler: search, method: HttpMethod.POST, pattern: "/groups/:groupId/search" },
  { handler: rule, method: HttpMethod.POST, pattern: "/groups/:groupId/rules" },
  { handler: importPage, method: HttpMethod.GET, pattern: "/groups/:groupId/import" },
  { handler: importList, method: HttpMethod.POST, pattern: "/groups/:groupId/import" },
  { handler: importPart, method: HttpMethod.POST, pattern: "/groups/:groupId/import/parts" },
  { handler: finishImport, method: HttpMethod.POST, pattern: "/groups/:groupId/import/finish" },
  {
    handler: newOpportunity,
    method: HttpMethod.GET,
    pattern: "/groups/:groupId/opportunities/new",
  },
  { handler: addOpportunity, method: HttpMethod.POST, pattern: "/groups/:groupId/opportunities" },
  { handler: lot, method: HttpMethod.GET, pattern: "/opportunities/:opportunityId" },
  {
    handler: simulation,
    method: HttpMethod.GET,
    pattern: "/opportunities/:opportunityId/simulation",
  },
  { handler: dossier, method: HttpMethod.GET, pattern: "/opportunities/:opportunityId/dossier" },
  {
    handler: groupSimulation,
    method: HttpMethod.GET,
    pattern: "/opportunities/:opportunityId/group-simulation",
  },
  { handler: costsCsv, method: HttpMethod.GET, pattern: "/opportunities/:opportunityId/costs.csv" },
  { handler: scenario, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/scenario" },
  {
    handler: addCostLine,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/cost-lines",
  },
  {
    handler: editCostLine,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/cost-lines/:lineId",
  },
  {
    handler: deleteCostLine,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/cost-lines/:lineId/remove",
  },
  {
    handler: documents,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/documents",
  },
  {
    handler: checklistAnswer,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/checklist",
  },
  { handler: debt, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/debts" },
  { handler: lotField, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/fields" },
  {
    handler: saleTerms,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/sale-terms",
  },
  {
    handler: debtRemoval,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/debts/:debtId/remove",
  },
  {
    handler: professionalReview,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/reviews",
  },
  { handler: vote, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/votes" },
  { handler: move, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/move" },
  {
    handler: undoMove,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/move/undo",
  },
  {
    handler: resumeMoves,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/move/resume",
  },
  { handler: join, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/deal/join" },
  {
    handler: dealMember,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/deal/members/:personId",
  },
  {
    handler: shareMode,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/deal/share-mode",
  },
  {
    handler: dealTerms,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/deal/terms",
  },
  { handler: bid, method: HttpMethod.POST, pattern: "/opportunities/:opportunityId/bids" },
  {
    handler: bidStatus,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/bids/:bidId/status",
  },
  {
    handler: bidUndo,
    method: HttpMethod.POST,
    pattern: "/opportunities/:opportunityId/bids/:bidId/undo",
  },
] as const;

export async function handleRequest(
  request: Request,
  dependencies: Dependencies,
): Promise<Response> {
  const url = new URL(request.url);
  const themeChoice = themeFrom(request);
  if (request.method === HttpMethod.POST && url.pathname === THEME_PATH) {
    return changeTheme(request, url, themeChoice);
  }
  const email = await dependencies.authenticate(request);
  if (email == null) {
    return htmlResponse(
      page(
        frame(null, null, url, themeChoice, copy.signInTitle),
        messageBody(copy.signInTitle, [copy.signInHelp]),
      ),
      HttpStatus.UNAUTHORIZED,
    );
  }
  if (request.method === HttpMethod.POST && !isSameOrigin(request, url)) {
    return textResponse(copy.crossOriginRefused, HttpStatus.FORBIDDEN);
  }
  const match = matchRoute(routes, request.method, url.pathname);
  if (match == null) {
    return missingPage(url, themeChoice);
  }
  try {
    const actor = await signIn(dependencies.ports, email);
    return await match.handler({
      actor,
      parameters: match.parameters,
      ports: dependencies.ports,
      request,
      theme: themeChoice,
      url,
    });
  } catch (error) {
    if (error instanceof AbsentResourceError) {
      return missingPage(url, themeChoice);
    }
    if (error instanceof ValidationError) {
      return htmlResponse(
        page(
          frame(null, null, url, themeChoice, copy.checkTheForm),
          messageBody(
            copy.checkTheForm,
            error.problems.map((problem) => problemText(problem)),
          ),
        ),
        HttpStatus.BAD_REQUEST,
      );
    }
    console.error(error);
    return htmlResponse(
      page(
        frame(null, null, url, themeChoice, copy.failedTitle),
        messageBody(copy.failedTitle, [copy.failedHelp]),
      ),
      HttpStatus.SERVER_ERROR,
    );
  }
}

async function home(context: RequestContext): Promise<Response> {
  const [first] = await groupsOf(context.ports, context.actor);
  return redirect(first == null ? "/groups" : `/groups/${first.id}`);
}

async function groups(context: RequestContext): Promise<Response> {
  return render(
    context,
    null,
    copy.groups,
    groupsBody(await groupsOf(context.ports, context.actor)),
  );
}

async function newGroup(context: RequestContext): Promise<Response> {
  const form = await context.request.formData();
  const group = await createGroup(context.ports, context.actor, formText(form, "name"));
  return redirect(`/groups/${group.id}`);
}

async function opportunities(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const items = await listOpportunities(context.ports, context.actor, groupId);
  const feed = await activityFeed(context.ports, context.actor, groupId, ACTIVITY_FEED_LENGTH);
  const filter = listFilterFrom(context.url);
  const matches = filterOpportunities(items, filter);
  const list = {
    filter,
    matchCount: matches.length,
    page: pageOf(matches, Number(context.url.searchParams.get("page") ?? "1") || 1),
    totalCount: items.length,
  };
  return render(context, groupId, group.name, opportunitiesBody(group, list, feed));
}

async function board(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const items = await listOpportunities(context.ports, context.actor, groupId);
  return render(context, groupId, copy.board, boardBody(group, items));
}

async function bids(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  return render(
    context,
    groupId,
    copy.bids,
    bidsBody(await groupBids(context.ports, context.actor, groupId)),
  );
}

async function settings(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const details = await showGroup(context.ports, context.actor, groupId);
  const metrics = await groupPilotMetrics(context.ports, context.actor, groupId);
  return render(context, groupId, copy.members, settingsBody(details, metrics));
}

async function newMember(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const form = await context.request.formData();
  await addGroupMember(context.ports, context.actor, groupId, formText(form, "email"));
  return redirect(`/groups/${groupId}/settings`);
}

async function search(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const form = await context.request.formData();
  await saveSearch(context.ports, context.actor, groupId, {
    cities: formList(form, "cities"),
    kinds: enumList(Object.values(PropertyKind), formTexts(form, "kinds")),
    maximumPriceInCents: optionalCents(form, "maximumPrice"),
    minimumDiscountInBasisPoints: optionalBasisPoints(form, "minimumDiscount"),
    saleTypes: enumList(Object.values(SaleType), formTexts(form, "saleTypes")),
    states: formList(form, "states").map((state) => state.toUpperCase()),
  });
  return redirect(`/groups/${groupId}/settings`);
}

async function rule(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const form = await context.request.formData();
  const subject = enumValue(Object.values(DecisionSubject), formText(form, "subject"));
  const decisionRule = enumValue(Object.values(DecisionRule), formText(form, "rule"));
  if (subject == null || decisionRule == null) {
    throw new ValidationError(["rule"]);
  }
  await saveDecisionRule(context.ports, context.actor, groupId, { rule: decisionRule, subject });
  return redirect(`/groups/${groupId}/settings`);
}

async function importPage(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  return render(
    context,
    groupId,
    copy.import,
    importBody(group, { problem: null, rejectedRows: [], summary: null }),
  );
}

async function importList(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const form = await context.request.formData();
  const file = form.get("file");
  if (file == null || typeof file === "string") {
    throw new ValidationError(["file"]);
  }
  const list = readCaixaList(decodeListFile(new Uint8Array(await file.arrayBuffer())));
  if (list.problem != null) {
    return render(
      context,
      groupId,
      copy.import,
      importBody(group, { problem: list.problem, rejectedRows: [], summary: null }),
      HttpStatus.BAD_REQUEST,
    );
  }
  const summary = await importLots(
    context.ports,
    context.actor,
    groupId,
    list.lots,
    file.name,
    list.rejectedRows.length,
  );
  return render(
    context,
    groupId,
    copy.importResult,
    importBody(group, { problem: null, rejectedRows: list.rejectedRows, summary }),
  );
}

async function importPart(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const part = listPartFrom(await context.request.text());
  const list = readCaixaRows(part.head, part.lines, part.firstLineNumber);
  const summary = await importListPart(
    context.ports,
    context.actor,
    groupId,
    list.lots,
    part.origin,
  );
  return jsonResponse(partResult(list, summary));
}

async function finishImport(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  const { rejectedRows, report } = finishedListFrom(await context.request.formData());
  const summary = await finishListImport(context.ports, context.actor, groupId, report);
  return render(
    context,
    groupId,
    copy.importResult,
    importBody(group, { problem: null, rejectedRows, summary }),
  );
}

async function newOpportunity(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const { group } = await showGroup(context.ports, context.actor, groupId);
  return render(context, groupId, copy.addOpportunity, newOpportunityBody(group));
}

async function addOpportunity(context: RequestContext): Promise<Response> {
  const groupId = parameter(context, "groupId");
  const form = await context.request.formData();
  const state = formText(form, "state").toUpperCase();
  if (state.length !== STATE_CODE_LENGTH) {
    throw new ValidationError(["state"]);
  }
  const city = formText(form, "city");
  const manualLot: Lot = {
    address: formText(form, "address"),
    appraisalValueInCents: optionalCents(form, "appraisal"),
    bedroomCount: null,
    city: city.length === 0 ? null : city,
    description: formText(form, "description"),
    discountInBasisPoints: null,
    district: formText(form, "district"),
    kind: enumValue(Object.values(PropertyKind), formText(form, "kind")) ?? PropertyKind.OTHER,
    link: formText(form, "link"),
    parkingSpaceCount: null,
    priceInCents: optionalCents(form, "price"),
    privateAreaInSquareDecimeters: null,
    saleType: enumValue(Object.values(SaleType), formText(form, "saleType")),
    source: LotSource.MANUAL,
    sourceIdentifier: context.ports.identifiers(),
    state,
    totalAreaInSquareDecimeters: null,
  };
  const created = await createOpportunity(context.ports, context.actor, groupId, manualLot, {
    noticeLink: "",
    propertyRecordLink: "",
  });
  return redirect(`/opportunities/${created.id}`);
}

async function lot(context: RequestContext): Promise<Response> {
  const view = await showLot(
    context.ports,
    context.actor,
    parameter(context, "opportunityId"),
    requestedBid(context),
  );
  return render(context, view.opportunity.groupId, copy.lotPage, lotBody(view));
}

async function simulation(context: RequestContext): Promise<Response> {
  const view = await showLot(
    context.ports,
    context.actor,
    parameter(context, "opportunityId"),
    requestedBid(context),
  );
  return jsonResponse({
    figures: figures(view.analysis).text,
    geometry: rulerGeometry(view.analysis),
  });
}

async function dossier(context: RequestContext): Promise<Response> {
  const view = await showLot(
    context.ports,
    context.actor,
    parameter(context, "opportunityId"),
    null,
  );
  return render(
    context,
    view.opportunity.groupId,
    copy.dossier,
    dossierBody(view, context.ports.clock(), context.actor.displayName),
  );
}

async function groupSimulation(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const view = await showLot(context.ports, context.actor, opportunityId, null);
  const query = context.url.searchParams;
  const isSubmitted = query.has("contribution");
  const simulatedMode = isSubmitted
    ? enumValue(Object.values(ShareMode), query.get("shareMode") ?? "")
    : view.opportunity.shareMode;
  if (simulatedMode == null) {
    throw new ValidationError(["share-mode"]);
  }
  const rows = isSubmitted ? submittedRows(query) : savedRows(view.analysis.members);
  const simulated = isSubmitted
    ? await simulateGroup(context.ports, context.actor, opportunityId, {
        contributionsInCents: rows.map((row) => parseCents(row.contribution) ?? 0),
        shareMode: simulatedMode,
        typedSharesInBasisPoints: rows.map((row) =>
          row.share.length === 0 ? null : parseBasisPoints(row.share),
        ),
      })
    : null;
  return render(
    context,
    view.opportunity.groupId,
    copy.simulateGroup,
    groupSimulationBody(
      view.opportunity,
      {
        rows: [rows, emptyRows(EXTRA_SIMULATION_ROW_COUNT)].flat(),
        shareMode: simulatedMode,
      },
      simulated,
    ),
  );
}

function submittedRows(query: URLSearchParams): SimulationRow[] {
  const shares = query.getAll("share");
  const rows: SimulationRow[] = [];
  for (const [index, contribution] of query.getAll("contribution").entries()) {
    if (contribution.trim().length === 0) {
      continue;
    }
    if (parseCents(contribution) == null) {
      throw new ValidationError(["contributions"]);
    }
    rows.push({ contribution: contribution.trim(), share: (shares[index] ?? "").trim() });
  }
  return rows;
}

function savedRows(members: readonly DealMember[]): SimulationRow[] {
  return members.map((member) => ({
    contribution: centsToField(member.maximumContributionInCents),
    share: basisPointsToField(member.typedShareInBasisPoints),
  }));
}

function emptyRows(count: number): SimulationRow[] {
  return Array.from({ length: count }, () => ({ contribution: "", share: "" }));
}

async function costsCsv(context: RequestContext): Promise<Response> {
  const view = await showLot(
    context.ports,
    context.actor,
    parameter(context, "opportunityId"),
    null,
  );
  const amounts = view.analysis.evaluation.result?.lineAmountsInCents ?? [];
  const rows = [
    [["label", "group", "kind", "timing", "evidence", "source", "amount"]],
    view.analysis.scenario.costLines.map((line, index) => csvLine(line, amounts[index] ?? null)),
    view.analysis.debtLine == null
      ? []
      : [csvLine(view.analysis.debtLine, view.analysis.debtLine.amountInCents)],
  ].flat();
  return csvResponse(
    rows.map((row) => row.map((cell) => csvCell(cell)).join(",")).join("\n"),
    `costs-${view.opportunity.id}.csv`,
  );
}

function csvLine(line: CostLine, amountInCents: number | null): string[] {
  return [
    inertText(line.label),
    line.group,
    line.kind,
    line.timing,
    line.evidence.evidenceClass,
    inertText(line.evidence.source),
    centsToInput(amountInCents),
  ];
}

function inertText(text: string): string {
  return formulaStarts.some((start) => text.startsWith(start)) ? `'${text}` : text;
}

async function scenario(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  await saveScenarioInputs(context.ports, context.actor, opportunityId, {
    monthsToSale: optionalWholeNumber(form, "monthsToSale"),
    plannedBidInCents: optionalCents(form, "plannedBid"),
    salePriceEvidence: {
      evidenceClass:
        enumValue(Object.values(EvidenceClass), formText(form, "evidence")) ??
        EvidenceClass.MISSING,
      source: formText(form, "source"),
    },
    salePriceInCents: optionalCents(form, "salePrice"),
    targetProfitInCents: optionalCents(form, "targetProfit") ?? 0,
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function addCostLine(context: RequestContext): Promise<Response> {
  return storeCostLine(context, null);
}

async function editCostLine(context: RequestContext): Promise<Response> {
  return storeCostLine(context, parameter(context, "lineId"));
}

async function storeCostLine(context: RequestContext, lineId: string | null): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const kind = enumValue(Object.values(CostLineKind), formText(form, "kind")) ?? CostLineKind.FIXED;
  const parameterValue = isRateKind(kind)
    ? optionalBasisPoints(form, "parameter")
    : optionalCents(form, "parameter");
  const line: CostLine = {
    amountInCents: isRateKind(kind) ? null : parameterValue,
    evidence: {
      evidenceClass:
        enumValue(Object.values(EvidenceClass), formText(form, "evidence")) ??
        EvidenceClass.HYPOTHESIS,
      source: formText(form, "source"),
    },
    group: enumValue(Object.values(CostGroup), formText(form, "group")) ?? CostGroup.ACQUISITION,
    isItemized: formText(form, "itemized") === "yes",
    kind,
    label: formText(form, "label"),
    rateInBasisPoints: isRateKind(kind) ? parameterValue : null,
    timing:
      enumValue(Object.values(CostTiming), formText(form, "timing")) ?? CostTiming.BEFORE_SALE,
  };
  await saveCostLine(context.ports, context.actor, opportunityId, line, lineId);
  return redirect(`/opportunities/${opportunityId}`);
}

async function deleteCostLine(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  await removeCostLine(context.ports, context.actor, opportunityId, parameter(context, "lineId"));
  return redirect(`/opportunities/${opportunityId}`);
}

async function documents(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  await updateDocuments(context.ports, context.actor, opportunityId, {
    noticeLink: formText(form, "noticeLink"),
    propertyRecordLink: formText(form, "propertyRecordLink"),
    sourceLink: formText(form, "sourceLink"),
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function checklistAnswer(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const item = enumValue(Object.values(ChecklistItem), formText(form, "item"));
  const status = enumValue(Object.values(ChecklistStatus), formText(form, "status"));
  if (item == null || status == null) {
    throw new ValidationError(["checklist"]);
  }
  await answerChecklistItem(context.ports, context.actor, opportunityId, {
    item,
    note: formText(form, "note"),
    source: formText(form, "source"),
    status,
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function lotField(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const field = enumValue(Object.values(LotField), formText(form, "field"));
  const evidenceClass = enumValue(Object.values(EvidenceClass), formText(form, "evidence"));
  if (field == null || evidenceClass == null) {
    throw new ValidationError(["field"]);
  }
  await recordLotField(
    context.ports,
    context.actor,
    opportunityId,
    field,
    fieldValueFrom(field, formText(form, "value")),
    { evidenceClass, source: formText(form, "source") },
  );
  return redirect(`/opportunities/${opportunityId}`);
}

async function saleTerms(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const financingAcceptance = enumValue(Object.values(Acceptance), formText(form, "financing"));
  const fgtsAcceptance = enumValue(Object.values(Acceptance), formText(form, "fgts"));
  const occupancy = enumValue(Object.values(Occupancy), formText(form, "occupancy"));
  if (financingAcceptance == null || fgtsAcceptance == null || occupancy == null) {
    throw new ValidationError(["sale-terms"]);
  }
  await saveSaleTerms(context.ports, context.actor, opportunityId, {
    auctioneer: formText(form, "auctioneer"),
    commissionRule: formText(form, "commissionRule"),
    declaredDebts: formText(form, "declaredDebts"),
    fgtsAcceptance,
    financingAcceptance,
    occupancy,
    paymentRules: formText(form, "paymentRules"),
    source: formText(form, "source"),
    stages: stagesFrom(form),
  });
  return redirect(`/opportunities/${opportunityId}`);
}

function stagesFrom(form: FormData): AuctionStage[] {
  const prices = formTexts(form, "stagePrice");
  const stages: AuctionStage[] = [];
  for (const [index, date] of formTexts(form, "stageDate").entries()) {
    if (date.trim().length === 0) {
      continue;
    }
    const priceText = (prices[index] ?? "").trim();
    const minimumPriceInCents = priceText.length === 0 ? null : parseCents(priceText);
    if (priceText.length > 0 && minimumPriceInCents == null) {
      throw new ValidationError([SaleTermsProblem.STAGE_PRICE]);
    }
    stages.push({ minimumPriceInCents, startsOn: date.trim() });
  }
  return stages;
}

function fieldValueFrom(field: LotField, text: string): LotFieldValue {
  if (text.length === 0) {
    return null;
  }
  const value =
    field === LotField.SALE_TYPE ? enumValue(Object.values(SaleType), text) : parseCents(text);
  if (value == null) {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

async function debt(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const kind = enumValue(Object.values(DebtKind), formText(form, "kind"));
  const status = enumValue(Object.values(DebtStatus), formText(form, "status"));
  const payer = enumValue(Object.values(DebtPayer), formText(form, "payer"));
  if (kind == null || status == null || payer == null) {
    throw new ValidationError(["debt"]);
  }
  const principalInCents = optionalCents(form, "principal");
  const fineInCents = centsOrZero(form, "fine");
  const interestInCents = centsOrZero(form, "interest");
  if (principalInCents == null || fineInCents == null || interestInCents == null) {
    throw new ValidationError([DebtProblem.AMOUNTS]);
  }
  const yearText = formText(form, "year");
  const year = yearText.length === 0 ? null : parseWholeNumber(yearText);
  if (yearText.length > 0 && year == null) {
    throw new ValidationError([DebtProblem.YEAR]);
  }
  await recordDebt(context.ports, context.actor, opportunityId, {
    description: formText(form, "description"),
    fineInCents,
    interestInCents,
    kind,
    payer,
    principalInCents,
    referenceDate: formText(form, "referenceDate"),
    source: formText(form, "source"),
    status,
    year,
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function debtRemoval(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  await removeDebt(context.ports, context.actor, opportunityId, parameter(context, "debtId"));
  return redirect(`/opportunities/${opportunityId}`);
}

async function professionalReview(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const profession = enumValue(Object.values(Profession), formText(form, "profession"));
  if (profession == null) {
    throw new ValidationError(["profession"]);
  }
  await recordReview(context.ports, context.actor, opportunityId, {
    profession,
    professionalName: formText(form, "professionalName"),
    registrationNumber: formText(form, "registrationNumber"),
    reviewedOn: formText(form, "reviewedOn"),
    scope: formText(form, "scope"),
    subjects: reviewSubjectsFrom(form),
  });
  return redirect(`/opportunities/${opportunityId}`);
}

function reviewSubjectsFrom(form: FormData): ReviewSubject[] {
  const subjects: ReviewSubject[] = [];
  for (const text of formTexts(form, "subjects")) {
    const subject = enumValue(allReviewSubjects(), text);
    if (subject == null) {
      throw new ValidationError([ReviewProblem.SUBJECTS]);
    }
    subjects.push(subject);
  }
  return subjects;
}

async function vote(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const subject = enumValue(Object.values(DecisionSubject), formText(form, "subject"));
  const choice = enumValue(Object.values(VoteChoice), formText(form, "choice"));
  if (subject == null || choice == null) {
    throw new ValidationError(["vote"]);
  }
  const result = await castVote(context.ports, context.actor, opportunityId, subject, choice);
  const fallback =
    subject === DecisionSubject.TRIAGE
      ? `/groups/${result.opportunity.groupId}`
      : `/opportunities/${opportunityId}`;
  return redirect(localPath(formText(form, "back"), fallback));
}

async function move(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const to = enumValue(Object.values(BoardColumn), formText(form, "to"));
  if (to == null) {
    throw new ValidationError(["column"]);
  }
  await moveCard(context.ports, context.actor, opportunityId, to, formText(form, "reason"));
  return redirect(`/opportunities/${opportunityId}`);
}

async function undoMove(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const moved = await undoAutomaticMove(context.ports, context.actor, opportunityId);
  return redirect(localPath(formText(form, "back"), `/groups/${moved.groupId}`));
}

async function resumeMoves(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  await resumeAutomaticMoves(context.ports, context.actor, opportunityId);
  return redirect(`/opportunities/${opportunityId}`);
}

async function join(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  await joinDeal(context.ports, context.actor, opportunityId);
  return redirect(`/opportunities/${opportunityId}`);
}

async function dealMember(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  await updateDealMember(context.ports, context.actor, opportunityId, {
    maximumContributionInCents: optionalCents(form, "maximumContribution"),
    personId: parameter(context, "personId"),
    role: enumValue(Object.values(MemberRole), formText(form, "role")) ?? MemberRole.MEMBER,
    typedShareInBasisPoints: optionalBasisPoints(form, "typedShare"),
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function shareMode(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const mode = enumValue(Object.values(ShareMode), formText(form, "shareMode"));
  if (mode == null) {
    throw new ValidationError(["share-mode"]);
  }
  await setShareMode(context.ports, context.actor, opportunityId, mode);
  return redirect(`/opportunities/${opportunityId}`);
}

async function dealTerms(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  await setDealTerms(context.ports, context.actor, opportunityId, {
    exitRule: formText(form, "exitRule"),
    purchaseStructure: enumValue(
      Object.values(PurchaseStructure),
      formText(form, "purchaseStructure"),
    ),
  });
  return redirect(`/opportunities/${opportunityId}`);
}

async function bid(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const amountInCents = parseCents(formText(form, "amount"));
  const status = enumValue(Object.values(BidStatus), formText(form, "status"));
  if (amountInCents == null || status == null) {
    throw new ValidationError(["bid"]);
  }
  const terms = bidTermsFrom(form);
  if (status === BidStatus.PLACED && formText(form, "confirmed") !== "yes") {
    const view = await showLot(context.ports, context.actor, opportunityId, amountInCents);
    return render(
      context,
      view.opportunity.groupId,
      copy.confirmBid,
      confirmBidBody(view, amountInCents, terms),
    );
  }
  await recordBid(context.ports, context.actor, opportunityId, amountInCents, status, terms);
  return redirect(`/opportunities/${opportunityId}`);
}

async function bidStatus(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  const form = await context.request.formData();
  const status = enumValue(Object.values(BidStatus), formText(form, "status"));
  if (status == null) {
    throw new ValidationError(["status"]);
  }
  await changeBidStatus(
    context.ports,
    context.actor,
    opportunityId,
    parameter(context, "bidId"),
    status,
  );
  return redirect(`/opportunities/${opportunityId}`);
}

async function bidUndo(context: RequestContext): Promise<Response> {
  const opportunityId = parameter(context, "opportunityId");
  await undoBid(context.ports, context.actor, opportunityId, parameter(context, "bidId"));
  return redirect(`/opportunities/${opportunityId}`);
}

async function changeTheme(request: Request, url: URL, themeChoice: Theme): Promise<Response> {
  if (!isSameOrigin(request, url)) {
    return textResponse(copy.crossOriginRefused, HttpStatus.FORBIDDEN);
  }
  const form = await request.formData();
  const next = nextTheme(themeChoice);
  const cookie = `${THEME_COOKIE_NAME}=${next}; Path=/; Max-Age=${String(THEME_COOKIE_MAXIMUM_AGE_IN_SECONDS)}; SameSite=Lax; Secure; HttpOnly`;
  return redirect(localPath(formText(form, "back"), "/"), cookie);
}

function isSameOrigin(request: Request, url: URL): boolean {
  return request.headers.get("Origin") === url.origin;
}

function render(
  context: RequestContext,
  groupId: string | null,
  title: string,
  body: SafeHtml,
  status: HttpStatus = HttpStatus.OK,
): Response {
  return htmlResponse(
    page(frame(context.actor, groupId, context.url, context.theme, title), body),
    status,
  );
}

function missingPage(url: URL, themeChoice: Theme): Response {
  return htmlResponse(
    page(
      frame(null, null, url, themeChoice, copy.missingPageTitle),
      messageBody(copy.missingPageTitle, [copy.missingPageHelp]),
    ),
    HttpStatus.MISSING,
  );
}

function frame(
  person: Person | null,
  groupId: string | null,
  url: URL,
  themeChoice: Theme,
  title: string,
): PageFrame {
  return { groupId, path: url.pathname, person, theme: themeChoice, title };
}

function parameter(context: RequestContext, name: string): string {
  return context.parameters[name] ?? "";
}

function bidTermsFrom(form: FormData): BidTerms {
  const depositText = formText(form, "deposit");
  const stageText = formText(form, "stage");
  const depositInCents = depositText.length === 0 ? null : parseCents(depositText);
  const stageNumber = stageText.length === 0 ? null : parseWholeNumber(stageText);
  if (depositText.length > 0 && depositInCents == null) {
    throw new ValidationError([BidProblem.DEPOSIT]);
  }
  if (stageText.length > 0 && stageNumber == null) {
    throw new ValidationError([BidProblem.STAGE]);
  }
  return {
    depositInCents,
    paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, "paymentMethod")),
    stageNumber,
  };
}

function listFilterFrom(url: URL): ListFilter {
  const query = url.searchParams;
  return {
    city: query.get("city") ?? "",
    column: enumValue(Object.values(BoardColumn), query.get("column") ?? ""),
    isAwaitingMyVote: query.get("awaitingMyVote") === "true",
    kind: enumValue(Object.values(PropertyKind), query.get("kind") ?? ""),
  };
}

function requestedBid(context: RequestContext): number | null {
  const text = context.url.searchParams.get("bid");
  return text == null ? null : parseCents(text);
}

function themeFrom(request: Request): Theme {
  const cookies = request.headers.get("Cookie") ?? "";
  const match = /(?:^|;\s*)theme=([a-z]+)/u.exec(cookies);
  return enumValue(Object.values(Theme), match?.[1] ?? "") ?? Theme.SYSTEM;
}

function nextTheme(current: Theme): Theme {
  switch (current) {
    case Theme.DARK: {
      return Theme.LIGHT;
    }
    case Theme.LIGHT: {
      return Theme.SYSTEM;
    }
    case Theme.SYSTEM: {
      return Theme.DARK;
    }
  }
}

function enumList<T extends string>(members: readonly T[], texts: readonly string[]): T[] {
  const items: T[] = [];
  for (const text of texts) {
    const member = enumValue(members, text);
    if (member != null) {
      items.push(member);
    }
  }
  return items;
}

function csvCell(text: string): string {
  return /[",\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export type Dependencies = {
  authenticate: (request: Request) => Promise<string | null>;
  ports: Ports;
};

type RequestContext = {
  actor: Person;
  parameters: Readonly<Record<string, string>>;
  ports: Ports;
  request: Request;
  theme: Theme;
  url: URL;
};
