import type { ReviewSubject } from "#source/domain/review.ts";
import type { MissingInput } from "#source/domain/scenario.ts";
import type { Task } from "#source/domain/tasks.ts";
import { RowProblem } from "#source/adapters/caixa/caixa-list.ts";
import { enumValue } from "#source/adapters/http/forms.ts";
import { DealChange } from "#source/application/deal.ts";
import { LinkKind } from "#source/application/opportunities.ts";
import { SettingsPart } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn, MoveReason } from "#source/domain/board.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { DebtKind, DebtPayer, DebtPeriod, DebtStatus } from "#source/domain/debt.ts";
import { DecisionOutcome, DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { ChecklistItem, ChecklistStatus, SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from "#source/domain/group.ts";
import { LotField, PropertyKind } from "#source/domain/lot.ts";
import { DealAssumption, isDealAssumption, Profession } from "#source/domain/review.ts";
import { Acceptance, Occupancy, SaleTermsPart } from "#source/domain/sale-terms.ts";
import { ScenarioInput } from "#source/domain/scenario.ts";
import { TaskEffect, TaskKind } from "#source/domain/tasks.ts";

export const copy = {
  activityTitle: "Done on its own",
  addCostLine: "Add a line",
  addDebt: "Record a debt",
  addMember: "Add member",
  addOpportunity: "Add a lot by hand",
  addReview: "Record a professional review",
  address: "Address",
  aggregateItemized: "Itemized",
  aggregateLeft: "Left to itemize",
  aggregateTotal: "To itemize",
  amount: "Amount",
  anyColumn: "Any column",
  anyKind: "Any kind",
  applyFilters: "Filter",
  appraisal: "Appraisal",
  auctionStage: "Auction stage",
  auctioneer: "Auctioneer",
  author: "Recorded by",
  automaticAuthor: "Knockdown",
  awaitingMyVote: "Only lots waiting for my vote",
  bidAboveCeiling: "This bid is above the group ceiling.",
  bidAmount: "Bid",
  bidLimit: "Bid limit",
  bidStatus: "Status",
  bidder: "Bidder",
  bidderPending: "No bidder yet",
  bids: "My bids",
  bidsAboveCeiling: "Bids above the group ceiling",
  blankChoice: "Not set",
  board: "Board",
  boardColumn: "Board column",
  breakEvenNote: "Calculations on hypotheses. They are limits, not advice.",
  breakEvenTitle: "Break-even points",
  buyerDebts: "Debts the buyer pays",
  calculationPending: "Not calculated",
  cardsMoved: "Cards moved",
  cashBeforeSale: "Cash before sale",
  ceiling: "Group ceiling",
  changeSaleTerms: "Change the sale terms",
  changedParts: "Changed",
  checkTheForm: "Check the form",
  checkThisPart: "Check this part of the form:",
  checkedAgain: "Checked again, nothing changed",
  checklist: "Diligence checklist",
  cities: "Cities, separated by commas",
  city: "City",
  clearFilters: "Clear",
  commissionRule: "Commission rule",
  confirmBid: "Record the placed bid",
  confirmedInputs: "Confirmed scenario inputs on lots the group chose to bid on",
  costGroup: "Cost group",
  costRise: "Costs can rise",
  costSheet: "Cost sheet",
  coveredAssumptions: "Assumptions covered",
  createGroup: "Create the group",
  criticalTasksOpen: "Critical tasks open",
  crossOriginRefused: "Cross-origin requests cannot change data.",
  dealTerms: "Purchase structure and exit rule",
  debtKind: "Kind of debt",
  debtList: "Debts",
  debtPayer: "Who pays, a hypothesis until a lawyer reviews it",
  debtStatus: "Status",
  debtYear: "Year",
  decisionRules: "Decision rules",
  declaredDebts: "Debts the notice declares",
  deposit: "Deposit",
  description: "Description",
  discount: "Discount",
  district: "District",
  documents: "Documents",
  dossier: "Dossier",
  downloadCosts: "Download the cost sheet",
  editCostLine: "Edit or remove this line",
  email: "E-mail",
  emptyActivity: "Nothing happened on its own yet.",
  emptyBids: "No bids recorded yet.",
  emptyDebts: "No debt recorded yet.",
  emptyFilteredLots: "No lot matches these filters.",
  emptyGroups: "Start a group to track lots with your partners.",
  emptyOpportunities: "No lots yet. Import the CAIXA list of a state or add a lot by hand.",
  emptyReviews: "No review recorded yet.",
  evidence: "Evidence",
  exitRule: "Rule for leaving before the sale",
  failedHelp:
    "Knockdown hit an error and stopped. An import that fails saves nothing. Try again, and if it fails again, the Worker logs in the Cloudflare dashboard show the cause.",
  failedTitle: "This request did not finish",
  fgtsAcceptance: "FGTS",
  fieldHistory: "Every version of this value",
  fileLine: "Line",
  filterLots: "Filter the list",
  financingAcceptance: "Financing",
  fine: "Fine",
  foreignListHelp: "Knockdown looks for a header row with these columns, in any order:",
  foreignListTitle: "This file is not a CAIXA list",
  formula: "Formula",
  generatedBy: "Generated by",
  groupName: "Group name",
  groups: "Groups",
  heldNote:
    "Automatic moves are paused for this card until a member moves it forward or resumes them.",
  history: "History",
  import: "Import",
  importFile: "CAIXA list file",
  importHelp:
    "Download the list of a state on the CAIXA site, then upload the file here. Knockdown never visits the CAIXA site itself.",
  importResult: "Import result",
  interest: "Interest",
  join: "Join this deal",
  kind: "Property kind",
  kinds: "Property kinds",
  label: "Label",
  latestListMissing: "Not in the latest list",
  limitingMember: "Limits the group",
  link: "Link",
  locationPending: "Location pending",
  lotActivity: "Everything recorded on this lot",
  lotBids: "Bids on this lot",
  lotFacts: "Lot values and their evidence",
  lotPage: "Lot",
  lots: "Lots",
  lotsChanged: "Changed",
  lotsChecked: "Lots checked",
  lotsCreated: "New",
  lotsDelisted: "Left the list",
  lotsSkipped: "Outside the saved search",
  lotsUnchanged: "Unchanged",
  maximumContribution: "Maximum contribution",
  maximumPrice: "Maximum price",
  medianDecision: "Median time from import to a triage decision",
  member: "Member",
  members: "Members",
  metric: "Metric",
  minimumDiscount: "Minimum discount",
  missingInput: "Not calculated, missing",
  missingPageHelp: "This page does not exist or belongs to another group.",
  missingPageTitle: "Not here",
  monthsToSale: "Months to sale",
  move: "Move",
  myShare: "My share",
  neededReviews: "Reviews this lot needs",
  needsLawyer: "Needs a lawyer",
  nextPage: "Next",
  nextStage: "Next auction stage",
  note: "Note",
  noticeLink: "Auction notice link",
  occupancy: "Declared occupancy",
  openGroups: "Open your groups",
  outsideDeal: "Not in this deal",
  pages: "Pages",
  partOfAggregate: "Part of the aggregate to itemize",
  paymentMethod: "Payment method",
  paymentRules: "Payment rules",
  pilotMetrics: "Pilot metrics",
  plannedBid: "Planned bid",
  pocketBidLimit: "Pocket bid limit",
  pocketCeiling: "Pocket ceiling",
  previousPage: "Previous",
  price: "Price",
  pricePending: "Price pending",
  principal: "Principal",
  profession: "Profession",
  professionalName: "Professional name",
  professionalReviews: "Professional reviews",
  profit: "Profit",
  profitShare: "Profit share",
  propertyRecordLink: "Property record link",
  propertyTaxSteps:
    "No city connector exists yet. Look up the property on the city hall portal, then record each year with its principal, fine, and interest.",
  purchaseStructure: "Purchase structure",
  purchaseStructurePending: "Pending until a lawyer reviews it",
  quickTriage: "Lots triaged within two days of import",
  rate: "Rate",
  reason: "Reason",
  recordBid: "Record the bid",
  recordDebt: "Record the debt",
  recordReview: "Record the review",
  referenceDate: "Reference date",
  registrationNumber: "Registration number",
  rejectedRows: "Rows not read",
  rejectedRowsHelp:
    "Knockdown never guesses a row it cannot read. Fix the row in the file and import it again, or add the lot by hand.",
  remove: "Remove",
  result: "Result",
  resumeMoves: "Resume automatic moves",
  returnCeiling: "Return ceiling",
  returnOnBid: "Return on bid",
  returnOnTotalCost: "Return on total cost",
  reviewed: "Reviewed",
  reviewedByLawyer: "Reviewed by a lawyer",
  reviewedOn: "Review date",
  role: "Role",
  ruler: "Deal ruler",
  rulerHelp: "Drag the hammer or use the arrow keys to try a bid.",
  runSimulation: "Simulate",
  saleDrop: "Sale price can fall",
  salePrice: "Sale price",
  saleTerms: "Sale terms",
  saleTermsHistory: "Every version of the sale terms",
  saleType: "Sale type",
  saleTypes: "Sale types",
  save: "Save",
  savedSearch: "Saved search",
  scenario: "Scenario",
  scope: "Scope and conclusion",
  sensitivity: "Sensitivity",
  shareMode: "Shares",
  sharesMissing: "Missing:",
  sharesOver: "Over by:",
  shortfall: "Missing",
  signInHelp: "Sign in through Cloudflare Access to use Knockdown.",
  signInTitle: "Sign in",
  signOut: "Sign out",
  simulate: "Try this bid",
  simulateGroup: "Simulate another group",
  simulationNote: "Nothing here changes the saved deal.",
  simulationResult: "Simulated group",
  skipLink: "Skip to content",
  source: "Source",
  sourceLink: "Source link",
  sourcePending: "Source pending",
  stageDate: "Date of stage",
  stagePrice: "Minimum price",
  stagesPending: "No auction stage recorded",
  state: "State",
  states: "States, separated by commas",
  suggestedPerson: "Suggested person",
  targetProfit: "Target profit",
  taskAffects: "Affects",
  taskNeeds: "Needs",
  taskReason: "Why",
  tasks: "Open tasks",
  theme: "Theme",
  timing: "Paid",
  total: "Total",
  totalCost: "Total cost",
  triage: "Triage",
  triageAnalyze: "Analyze",
  triageDiscard: "Discard",
  typedShare: "Typed share (%)",
  undo: "Undo",
  value: "Value",
  vote: "Vote",
  voteAgainst: "Against",
  voteFor: "For",
  waitingFor: "Waiting for",
  waitingForReview: "Waiting for a review",
  weeklyTriage: "Lots triaged per week, by the Monday that starts the week",
} as const;

export const problemTexts: Readonly<Record<string, string>> = {
  "acceptance-without-source": "Say where the financing or FGTS answer comes from.",
  amount: "An amount is negative or is not a valid number.",
  bid: "Type the bid amount and choose its status.",
  "bid-deposit": "The deposit must be an amount of zero or more.",
  "bid-owner": "Only the person who recorded this bid can undo it.",
  "bid-stage": "Choose a valid auction stage.",
  checklist: "Choose a checklist item and its status.",
  "checklist-item": "That checklist item does not apply to the sale type of this lot.",
  "class-without-value": "Type the value, or mark it as missing.",
  column: "Choose the column to move the card to.",
  "confirmation-without-source": "A confirmed value needs its source.",
  contributions: "Type at least one contribution, each an amount of zero or more.",
  debt: "Choose the kind of debt, its status, and who pays it.",
  "debt-amounts":
    "Type the principal, the fine, and the interest. None can be negative, and the total must be above zero.",
  "debt-source": "Say where the debt was found.",
  "debt-year": "Type a valid year for the debt.",
  duplicate: "This lot is already in the group.",
  email: "Type a valid e-mail address.",
  field: "Choose the value to record and how it is known.",
  file: "Choose the CAIXA list file to import.",
  "itemized-kind": "The aggregate line cannot be marked as one of its own parts.",
  label: "Type a label for the cost line.",
  member: "Choose a member of this deal and type a valid contribution.",
  "months-to-sale": "Type the months to sale as a whole number of zero or more.",
  name: "Type a name.",
  person: "That person is not a member of this group.",
  profession: "Choose the profession of the reviewer.",
  "professional-name": "Type the name of the professional.",
  "reason-required": "Say why the card goes back or leaves the board.",
  "reference-date": "Type the date the debt amounts refer to.",
  "registration-number": "Type the registration number of the professional.",
  "review-date": "Type the date of the review.",
  rule: "Choose a decision rule for this subject.",
  "sale-price-source": "A confirmed sale price needs its source.",
  "sale-terms": "Answer the financing, FGTS, and occupancy questions.",
  "same-column": "The card is already in that column.",
  scope: "Describe what the professional reviewed.",
  "share-mode": "Choose a share mode.",
  source: "A confirmed cost needs its source.",
  "stage-date": "Type a valid date for each auction stage.",
  "stage-order": "List the auction stages in date order.",
  "stage-price": "The minimum price of a stage cannot be negative.",
  state: "Type the state as two letters, such as SE.",
  status: "Choose a bid status that fits this bid.",
  subjects: "Choose only subjects that this profession covers for this lot.",
  "target-profit": "Type the target profit as an amount.",
  undo: "This card has no automatic move to undo.",
  "value-kind": "That kind of value does not fit this field.",
  "value-out-of-range": "That value is outside the range this field allows.",
  "value-without-class": "Choose how the value is known.",
  vote: "Choose what you vote on and your vote.",
};

export function acceptanceLabel(acceptance: Acceptance): string {
  switch (acceptance) {
    case Acceptance.ACCEPTED: {
      return "Accepted for this lot";
    }
    case Acceptance.PENDING: {
      return "Not confirmed";
    }
    case Acceptance.REFUSED: {
      return "Not accepted for this lot";
    }
  }
}

export function activityLabel(kind: ActivityKind): string {
  switch (kind) {
    case ActivityKind.BID_RECORDED: {
      return "Recorded a bid";
    }
    case ActivityKind.BID_UNDONE: {
      return "Undid a bid";
    }
    case ActivityKind.CARD_MOVED: {
      return "Moved a card";
    }
    case ActivityKind.CHECKLIST_ANSWERED: {
      return "Answered a checklist item";
    }
    case ActivityKind.COST_LINE_REMOVED: {
      return "Removed a cost line";
    }
    case ActivityKind.COST_LINE_SAVED: {
      return "Saved a cost line";
    }
    case ActivityKind.DAILY_RUN: {
      return "Checked every card";
    }
    case ActivityKind.DEAL_CHANGED: {
      return "Changed the deal";
    }
    case ActivityKind.DEBT_RECORDED: {
      return "Recorded a debt";
    }
    case ActivityKind.DEBT_REMOVED: {
      return "Removed a debt";
    }
    case ActivityKind.DOCUMENTS_CHANGED: {
      return "Changed the documents of a lot";
    }
    case ActivityKind.LIST_IMPORTED: {
      return "Imported a list";
    }
    case ActivityKind.LOT_CHANGED: {
      return "Recorded a change in a lot";
    }
    case ActivityKind.LOT_CREATED: {
      return "Added a lot";
    }
    case ActivityKind.REVIEW_RECORDED: {
      return "Recorded a professional review";
    }
    case ActivityKind.SALE_TERMS_CHANGED: {
      return "Changed the sale terms of a lot";
    }
    case ActivityKind.SALE_TERMS_CHECKED: {
      return "Checked the sale terms again";
    }
    case ActivityKind.SCENARIO_CHANGED: {
      return "Changed the scenario";
    }
    case ActivityKind.SETTINGS_CHANGED: {
      return "Changed the group settings";
    }
    case ActivityKind.VOTE_CAST: {
      return "Recorded a vote";
    }
  }
}

export function bidStatusLabel(status: BidStatus): string {
  switch (status) {
    case BidStatus.LOST: {
      return "Lost";
    }
    case BidStatus.OUTBID: {
      return "Outbid";
    }
    case BidStatus.PLACED: {
      return "Placed";
    }
    case BidStatus.PLANNED: {
      return "Planned";
    }
    case BidStatus.WITHDRAWN: {
      return "Withdrawn";
    }
    case BidStatus.WON: {
      return "Won";
    }
  }
}

export function bindingLabel(limit: BindingLimit): string {
  switch (limit) {
    case BindingLimit.BOTH: {
      return "Return and pocket bind together";
    }
    case BindingLimit.POCKET: {
      return "The pocket binds";
    }
    case BindingLimit.RETURN: {
      return "The return binds";
    }
  }
}

export function boardColumnLabel(column: BoardColumn): string {
  switch (column) {
    case BoardColumn.BID_PLACED: {
      return "Bid placed";
    }
    case BoardColumn.DILIGENCE: {
      return "Diligence";
    }
    case BoardColumn.DISCARDED: {
      return "Discarded";
    }
    case BoardColumn.DISCOVERED: {
      return "Discovered";
    }
    case BoardColumn.IN_ANALYSIS: {
      return "In analysis";
    }
    case BoardColumn.READY_TO_BID: {
      return "Ready to bid";
    }
    case BoardColumn.WON: {
      return "Won";
    }
  }
}

export function boardRuleLabel(column: BoardColumn): string {
  switch (column) {
    case BoardColumn.BID_PLACED: {
      return "A bid was recorded as placed";
    }
    case BoardColumn.DILIGENCE: {
      return "The notice and the property record links are recorded";
    }
    case BoardColumn.DISCARDED: {
      return "Triage rejected it, or a member discarded it with a reason";
    }
    case BoardColumn.DISCOVERED: {
      return "Imported or typed, and inside the saved search";
    }
    case BoardColumn.IN_ANALYSIS: {
      return "Triage passed";
    }
    case BoardColumn.READY_TO_BID: {
      return "No critical task, a ceiling, and everyone voted to bid";
    }
    case BoardColumn.WON: {
      return "A bid was recorded as won";
    }
  }
}

export function checklistLabel(item: ChecklistItem): string {
  switch (item) {
    case ChecklistItem.APPEAL_RISK: {
      return "Pending appeals against the sale";
    }
    case ChecklistItem.AREA_AND_REGULARIZATION: {
      return "Area and regularization of the building";
    }
    case ChecklistItem.ASSETS_INCLUDED: {
      return "Assets included in the unit";
    }
    case ChecklistItem.AUCTION_NOTICE: {
      return "Auction notice read";
    }
    case ChecklistItem.AUCTION_STAGES: {
      return "First and second auction dates";
    }
    case ChecklistItem.COMMISSION: {
      return "Auctioneer commission";
    }
    case ChecklistItem.CONDOMINIUM_DEBTS: {
      return "Condominium debts";
    }
    case ChecklistItem.COURT_APPROVAL: {
      return "Court approval of the sale";
    }
    case ChecklistItem.COURT_CASE: {
      return "Court case number and status";
    }
    case ChecklistItem.DEBT_RESPONSIBILITY: {
      return "Who pays the debts according to the notice";
    }
    case ChecklistItem.DEPOSIT_RULES: {
      return "Deposit rules";
    }
    case ChecklistItem.EVICTION_STEPS: {
      return "Eviction steps and costs";
    }
    case ChecklistItem.FINANCING: {
      return "Financing and FGTS acceptance for this lot";
    }
    case ChecklistItem.FORMER_OWNER_PREFERENCE: {
      return "Former owner preference right";
    }
    case ChecklistItem.LIENS: {
      return "Liens on the property record";
    }
    case ChecklistItem.MUNICIPAL_PROPERTY_TAX: {
      return "Municipal property tax debt";
    }
    case ChecklistItem.OCCUPANCY: {
      return "Occupancy";
    }
    case ChecklistItem.PAYMENT_RULES: {
      return "Payment rules";
    }
    case ChecklistItem.POSSESSION_ORDER: {
      return "Order to take possession";
    }
    case ChecklistItem.PROPERTY_RECORD: {
      return "Current property record";
    }
    case ChecklistItem.PROPOSAL_RULES: {
      return "Proposal rules";
    }
    case ChecklistItem.REGISTRATION_COSTS: {
      return "Transfer tax, deed, and registry costs";
    }
    case ChecklistItem.SUCCESSION_RISK: {
      return "Risk of inheriting the company debts";
    }
  }
}

export function checklistStatusLabel(status: ChecklistStatus): string {
  switch (status) {
    case ChecklistStatus.CLEAR: {
      return "Clear";
    }
    case ChecklistStatus.CONCERN: {
      return "Concern";
    }
    case ChecklistStatus.OPEN: {
      return "Open";
    }
  }
}

export function costGroupLabel(group: CostGroup): string {
  switch (group) {
    case CostGroup.ACQUISITION: {
      return "Acquisition";
    }
    case CostGroup.CARRYING: {
      return "Carrying";
    }
    case CostGroup.EXIT: {
      return "Exit";
    }
    case CostGroup.REGULARIZATION: {
      return "Regularization and possession";
    }
    case CostGroup.RENOVATION: {
      return "Renovation";
    }
    case CostGroup.TAX: {
      return "Tax";
    }
  }
}

export function costKindLabel(kind: CostLineKind): string {
  switch (kind) {
    case CostLineKind.AGGREGATE: {
      return "Aggregate to itemize";
    }
    case CostLineKind.FIXED: {
      return "Fixed";
    }
    case CostLineKind.INCOME_TAX: {
      return "Income tax rate on the gain";
    }
    case CostLineKind.MONTHLY: {
      return "Monthly";
    }
    case CostLineKind.PERCENTAGE_OF_BID: {
      return "Percentage of the bid";
    }
    case CostLineKind.PERCENTAGE_OF_SALE: {
      return "Percentage of the sale price";
    }
  }
}

export function dealChangeLabel(change: DealChange): string {
  switch (change) {
    case DealChange.JOINED: {
      return "Joined the deal";
    }
    case DealChange.LEFT: {
      return "Left the deal";
    }
    case DealChange.MEMBER_UPDATED: {
      return "Changed a member";
    }
    case DealChange.SHARE_MODE: {
      return "Changed the share mode";
    }
    case DealChange.TERMS: {
      return "Changed the purchase structure or the exit rule";
    }
  }
}

export function debtKindLabel(kind: DebtKind): string {
  switch (kind) {
    case DebtKind.CONDOMINIUM: {
      return "Condominium";
    }
    case DebtKind.MUNICIPAL_PROPERTY_TAX: {
      return "Municipal property tax";
    }
    case DebtKind.OTHER: {
      return "Other debt";
    }
  }
}

export function debtPayerLabel(payer: DebtPayer): string {
  switch (payer) {
    case DebtPayer.BUYER: {
      return "The buyer";
    }
    case DebtPayer.SALE_PROCEEDS: {
      return "The sale price";
    }
    case DebtPayer.SELLER: {
      return "The seller";
    }
  }
}

export function debtPeriodLabel(period: DebtPeriod): string {
  switch (period) {
    case DebtPeriod.ACQUISITION_YEAR: {
      return "From the year of the acquisition";
    }
    case DebtPeriod.AFTER_ACQUISITION: {
      return "From the years after the acquisition";
    }
    case DebtPeriod.BEFORE_ACQUISITION: {
      return "From the years before the acquisition";
    }
    case DebtPeriod.WITHOUT_YEAR: {
      return "Without a year";
    }
  }
}

export function debtStatusLabel(status: DebtStatus): string {
  switch (status) {
    case DebtStatus.ACTIVE_DEBT: {
      return "In active debt";
    }
    case DebtStatus.INSTALLMENTS: {
      return "In installments";
    }
    case DebtStatus.OPEN: {
      return "Open";
    }
  }
}

export function decisionRuleLabel(rule: DecisionRule): string {
  switch (rule) {
    case DecisionRule.EVERYONE: {
      return "Everyone";
    }
    case DecisionRule.MAJORITY_OF_PEOPLE: {
      return "Majority of people";
    }
    case DecisionRule.MAJORITY_OF_SHARES: {
      return "Majority of shares";
    }
  }
}

export function decisionSubjectLabel(subject: DecisionSubject): string {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER: {
      return "Accept a purchase offer";
    }
    case DecisionSubject.ENTER_AUCTION: {
      return "Bid in this auction";
    }
    case DecisionSubject.RENOVATION_OVER_BUDGET: {
      return "Spend over the renovation budget";
    }
    case DecisionSubject.SET_CEILING: {
      return "Set the ceiling";
    }
    case DecisionSubject.TRIAGE: {
      return "Triage";
    }
  }
}

export function entryCountText(entryCount: number): string {
  return `Show all ${String(entryCount)} entries`;
}

export function evidenceLabel(evidenceClass: EvidenceClass): string {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED: {
      return "Confirmed";
    }
    case EvidenceClass.HYPOTHESIS: {
      return "Hypothesis";
    }
    case EvidenceClass.MISSING: {
      return "Missing";
    }
    case EvidenceClass.REPORTED: {
      return "Reported";
    }
  }
}

export function filteredCountText(shownCount: number, totalCount: number): string {
  return `Showing ${String(shownCount)} of ${String(totalCount)} lots`;
}

export function hoursText(hourCount: number | null): string {
  return hourCount == null ? "" : `${String(hourCount)} hours`;
}

export function groupProblemLabel(problem: GroupProblem): string {
  switch (problem) {
    case GroupProblem.BIDDER_COUNT: {
      return "Choose exactly one bidder";
    }
    case GroupProblem.MEMBER_COUNT: {
      return "A deal needs at least two members";
    }
    case GroupProblem.MISSING_CONTRIBUTION: {
      return "Every member needs a maximum contribution";
    }
    case GroupProblem.TYPED_SHARES_TOTAL: {
      return "Typed shares must add up to 100.00%";
    }
  }
}

export function linkKindLabel(kind: LinkKind): string {
  switch (kind) {
    case LinkKind.NOTICE: {
      return "Auction notice";
    }
    case LinkKind.PROPERTY_RECORD: {
      return "Property record";
    }
    case LinkKind.SOURCE: {
      return "Source link";
    }
  }
}

export function lotFieldLabel(field: LotField): string {
  switch (field) {
    case LotField.APPRAISAL_VALUE: {
      return "Appraisal value";
    }
    case LotField.DISCOUNT: {
      return "Discount";
    }
    case LotField.PRICE: {
      return "Price";
    }
    case LotField.PRIVATE_AREA: {
      return "Private area";
    }
    case LotField.SALE_TYPE: {
      return "Sale type";
    }
    case LotField.TOTAL_AREA: {
      return "Total area";
    }
  }
}

export function moveReasonLabel(reason: MoveReason): string {
  switch (reason) {
    case MoveReason.BID_PLACED: {
      return "A bid was placed";
    }
    case MoveReason.BID_WON: {
      return "The bid won";
    }
    case MoveReason.DOCUMENTS_RECORDED: {
      return "The documents are recorded";
    }
    case MoveReason.READY_FOR_BID: {
      return "Ready for the bid";
    }
    case MoveReason.TRIAGE_APPROVED: {
      return "Triage approved";
    }
    case MoveReason.TRIAGE_REJECTED: {
      return "Triage rejected";
    }
    case MoveReason.UNDONE: {
      return "A member undid the automatic move";
    }
  }
}

export function missingInputLabel(missing: MissingInput): string {
  switch (missing.input) {
    case ScenarioInput.COST_LINE: {
      return missing.label;
    }
    case ScenarioInput.MONTHS_TO_SALE: {
      return copy.monthsToSale;
    }
    case ScenarioInput.SALE_PRICE: {
      return copy.salePrice;
    }
  }
}

export function occupancyLabel(occupancy: Occupancy): string {
  switch (occupancy) {
    case Occupancy.OCCUPIED: {
      return "Occupied";
    }
    case Occupancy.UNKNOWN: {
      return "Not declared";
    }
    case Occupancy.VACANT: {
      return "Vacant";
    }
  }
}

export function outcomeLabel(outcome: DecisionOutcome): string {
  switch (outcome) {
    case DecisionOutcome.APPROVED: {
      return "Approved";
    }
    case DecisionOutcome.OPEN: {
      return "Open";
    }
    case DecisionOutcome.REJECTED: {
      return "Rejected";
    }
  }
}

export function pageText(pageNumber: number, pageCount: number): string {
  return `Page ${String(pageNumber)} of ${String(pageCount)}`;
}

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case PaymentMethod.CASH: {
      return "Cash";
    }
    case PaymentMethod.FINANCING: {
      return "Financing";
    }
    case PaymentMethod.INSTALLMENTS: {
      return "Installments";
    }
  }
}

export function professionLabel(profession: Profession): string {
  switch (profession) {
    case Profession.ACCOUNTANT: {
      return "Accountant";
    }
    case Profession.ENGINEER: {
      return "Engineer";
    }
    case Profession.LAWYER: {
      return "Lawyer";
    }
  }
}

export function propertyKindLabel(kind: PropertyKind): string {
  switch (kind) {
    case PropertyKind.APARTMENT: {
      return "Apartment";
    }
    case PropertyKind.COMMERCIAL: {
      return "Commercial";
    }
    case PropertyKind.HOUSE: {
      return "House";
    }
    case PropertyKind.LAND: {
      return "Land";
    }
    case PropertyKind.OTHER: {
      return "Other";
    }
  }
}

export function purchaseStructureLabel(structure: PurchaseStructure): string {
  switch (structure) {
    case PurchaseStructure.ALL_ON_RECORD: {
      return "Every member on the property record";
    }
    case PurchaseStructure.COMPANY: {
      return "A company of the members";
    }
    case PurchaseStructure.HOLDER_WITH_CONTRACT: {
      return "One holder with a contract between the members";
    }
  }
}

export function reviewSubjectLabel(subject: ReviewSubject): string {
  return isDealAssumption(subject) ? dealAssumptionLabel(subject) : checklistLabel(subject);
}

export function roleLabel(role: MemberRole): string {
  switch (role) {
    case MemberRole.BIDDER: {
      return "Bidder";
    }
    case MemberRole.MEMBER: {
      return "Member";
    }
  }
}

export function problemText(problem: string): string {
  return problemTexts[problem] ?? `${copy.checkThisPart} ${problem}`;
}

export function rowProblemLabel(problem: RowProblem): string {
  switch (problem) {
    case RowProblem.INVALID_STATE: {
      return "The state is not two letters";
    }
    case RowProblem.MISSING_IDENTIFIER: {
      return "The property number is missing";
    }
  }
}

export function saleInMonthsText(salePriceText: string, monthCount: number): string {
  return `${salePriceText} in ${String(monthCount)} months`;
}

export function saleTermsPartLabel(part: SaleTermsPart): string {
  switch (part) {
    case SaleTermsPart.AUCTIONEER: {
      return "Auctioneer";
    }
    case SaleTermsPart.COMMISSION_RULE: {
      return "Commission rule";
    }
    case SaleTermsPart.DECLARED_DEBTS: {
      return "Declared debts";
    }
    case SaleTermsPart.FGTS_ACCEPTANCE: {
      return "FGTS";
    }
    case SaleTermsPart.FINANCING_ACCEPTANCE: {
      return "Financing";
    }
    case SaleTermsPart.OCCUPANCY: {
      return "Occupancy";
    }
    case SaleTermsPart.PAYMENT_RULES: {
      return "Payment rules";
    }
    case SaleTermsPart.SOURCE: {
      return "Source";
    }
    case SaleTermsPart.STAGES: {
      return "Auction stages";
    }
  }
}

export function saleTypeLabel(saleType: SaleType): string {
  switch (saleType) {
    case SaleType.DIRECT_SALE: {
      return "Direct sale";
    }
    case SaleType.EXTRAJUDICIAL: {
      return "Extrajudicial";
    }
    case SaleType.ISOLATED_PRODUCTIVE_UNIT: {
      return "Isolated productive unit";
    }
    case SaleType.JUDICIAL: {
      return "Judicial";
    }
    case SaleType.OPEN_BIDDING: {
      return "Open bidding";
    }
  }
}

export function settingsPartLabel(part: SettingsPart): string {
  switch (part) {
    case SettingsPart.MEMBER: {
      return "Added a member";
    }
    case SettingsPart.RULE: {
      return "Changed a decision rule";
    }
    case SettingsPart.SEARCH: {
      return "Changed the saved search";
    }
  }
}

export function shareModeLabel(mode: ShareMode): string {
  switch (mode) {
    case ShareMode.EQUAL: {
      return "Equal shares";
    }
    case ShareMode.PROPORTIONAL: {
      return "Proportional to the maximum contribution";
    }
    case ShareMode.TYPED: {
      return "Typed percentages";
    }
  }
}

export function stageLabel(stageNumber: number): string {
  return `Stage ${String(stageNumber)}`;
}

export function taskLabel(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK: {
      return "Add the auction notice";
    }
    case TaskKind.ADD_PROPERTY_RECORD_LINK: {
      return "Add the property record";
    }
    case TaskKind.ADD_SOURCE_LINK: {
      return "Add the link to the source of this lot";
    }
    case TaskKind.CHECK_PROPERTY_TAX: {
      return "Check the municipal property tax debt";
    }
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE: {
      return "Choose the purchase structure with the lawyer";
    }
    case TaskKind.FILL_COST_LINE: {
      return "Fill in the cost line";
    }
    case TaskKind.FILL_MONTHS_TO_SALE: {
      return "Fill in the months to sale";
    }
    case TaskKind.FILL_SALE_PRICE: {
      return "Fill in the sale price";
    }
    case TaskKind.FIX_PURCHASE_GROUP: {
      return "Fix the purchase group";
    }
    case TaskKind.RECHECK_SALE_TERMS: {
      return "Check the sale terms again";
    }
    case TaskKind.REQUEST_REVIEW: {
      return "Get a professional review";
    }
    case TaskKind.RESOLVE_CONCERN: {
      return "Resolve the concern";
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      return "Settle the value the latest list contradicts";
    }
  }
}

export function taskReasonText(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK: {
      return "The auction notice sets the rules of the sale.";
    }
    case TaskKind.ADD_PROPERTY_RECORD_LINK: {
      return "The property record shows the owner and the liens.";
    }
    case TaskKind.ADD_SOURCE_LINK: {
      return "Every value of the lot needs a source.";
    }
    case TaskKind.CHECK_PROPERTY_TAX: {
      return "Unpaid property tax can become a cost of the buyer.";
    }
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE: {
      return "A group purchase needs a structure a lawyer approved.";
    }
    case TaskKind.FILL_COST_LINE: {
      return "A cost without an amount leaves the results not calculated.";
    }
    case TaskKind.FILL_MONTHS_TO_SALE: {
      return "Monthly costs need the time until the sale.";
    }
    case TaskKind.FILL_SALE_PRICE: {
      return "Every result starts from the sale price.";
    }
    case TaskKind.FIX_PURCHASE_GROUP: {
      return "The roles, shares, or contributions of the group do not fit together.";
    }
    case TaskKind.RECHECK_SALE_TERMS: {
      return "The auction is this week, and its dates and prices were last checked before that.";
    }
    case TaskKind.REQUEST_REVIEW: {
      return "A professional must review the assumptions of this profession.";
    }
    case TaskKind.RESOLVE_CONCERN: {
      return "A member marked this diligence item as a concern.";
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      return "The latest list disagrees with a value a member confirmed.";
    }
  }
}

export function taskEvidenceText(kind: TaskKind): string {
  switch (kind) {
    case TaskKind.ADD_NOTICE_LINK: {
      return "A link to the notice of this lot.";
    }
    case TaskKind.ADD_PROPERTY_RECORD_LINK: {
      return "A link to a recent copy of the property record.";
    }
    case TaskKind.ADD_SOURCE_LINK: {
      return "The link to the page of the lot.";
    }
    case TaskKind.CHECK_PROPERTY_TAX: {
      return "The debt of each year from the city hall portal, or the checklist answer.";
    }
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE: {
      return "The structure the group chose with its lawyer.";
    }
    case TaskKind.FILL_COST_LINE: {
      return "An amount or a rate with its evidence.";
    }
    case TaskKind.FILL_MONTHS_TO_SALE: {
      return "The number of months until the sale.";
    }
    case TaskKind.FILL_SALE_PRICE: {
      return "A sale price with its evidence.";
    }
    case TaskKind.FIX_PURCHASE_GROUP: {
      return "One bidder, a maximum contribution for each member, and shares that add up.";
    }
    case TaskKind.RECHECK_SALE_TERMS: {
      return "Open the notice and save the sale terms again, even if nothing changed.";
    }
    case TaskKind.REQUEST_REVIEW: {
      return "The professional's name, registration number, date, and scope.";
    }
    case TaskKind.RESOLVE_CONCERN: {
      return "A note and a source that clear the concern.";
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      return "A new version of the value with its source.";
    }
  }
}

export function taskEffectLabel(effect: TaskEffect): string {
  switch (effect) {
    case TaskEffect.BID_CEILING: {
      return "the bid ceiling";
    }
    case TaskEffect.EVIDENCE: {
      return "the evidence of the lot";
    }
    case TaskEffect.GROUP_SHARES: {
      return "the shares of the group";
    }
    case TaskEffect.PROFIT: {
      return "the profit";
    }
    case TaskEffect.READY_TO_BID: {
      return "the move to Ready to bid";
    }
  }
}

export function taskText(task: Task): string {
  const subject = taskSubjectLabel(task);
  return subject.length === 0 ? taskLabel(task.kind) : `${taskLabel(task.kind)}: ${subject}`;
}

export function timingLabel(timing: CostTiming): string {
  switch (timing) {
    case CostTiming.AT_SALE: {
      return "At the sale";
    }
    case CostTiming.BEFORE_SALE: {
      return "Before the sale";
    }
  }
}

function taskSubjectLabel(task: Task): string {
  switch (task.kind) {
    case TaskKind.ADD_NOTICE_LINK:
    case TaskKind.ADD_PROPERTY_RECORD_LINK:
    case TaskKind.ADD_SOURCE_LINK:
    case TaskKind.CHECK_PROPERTY_TAX:
    case TaskKind.CHOOSE_PURCHASE_STRUCTURE:
    case TaskKind.FILL_COST_LINE:
    case TaskKind.FILL_MONTHS_TO_SALE:
    case TaskKind.FILL_SALE_PRICE: {
      return task.subject;
    }
    case TaskKind.FIX_PURCHASE_GROUP: {
      const problem = enumValue(Object.values(GroupProblem), task.subject);
      return problem == null ? task.subject : groupProblemLabel(problem);
    }
    case TaskKind.RECHECK_SALE_TERMS: {
      return "";
    }
    case TaskKind.REQUEST_REVIEW: {
      const profession = enumValue(Object.values(Profession), task.subject);
      return profession == null ? task.subject : professionLabel(profession);
    }
    case TaskKind.RESOLVE_CONCERN: {
      const item = enumValue(Object.values(ChecklistItem), task.subject);
      return item == null ? task.subject : checklistLabel(item);
    }
    case TaskKind.RESOLVE_SOURCE_CONFLICT: {
      const field = enumValue(Object.values(LotField), task.subject);
      return field == null ? task.subject : lotFieldLabel(field);
    }
  }
}

function dealAssumptionLabel(assumption: DealAssumption): string {
  switch (assumption) {
    case DealAssumption.DEBT_PAYER: {
      return "Who pays the recorded debts";
    }
    case DealAssumption.INCOME_TAX_RATE: {
      return "Income tax rate on the gain";
    }
    case DealAssumption.PURCHASE_STRUCTURE: {
      return "Purchase structure of the group";
    }
    case DealAssumption.RENOVATION_COST: {
      return "Renovation cost and building condition";
    }
  }
}
