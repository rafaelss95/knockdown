import type { ReviewSubject } from "#source/domain/review.ts";
import type { Task } from "#source/domain/tasks.ts";
import { enumValue } from "#source/adapters/http/forms.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { BidStatus } from "#source/domain/bid.ts";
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
import { Acceptance, Occupancy } from "#source/domain/sale-terms.ts";
import { TaskKind } from "#source/domain/tasks.ts";

export const copy = {
  activityTitle: "Done on its own",
  addCostLine: "Add a line",
  addMember: "Add member",
  addOpportunity: "Add a lot by hand",
  address: "Address",
  aggregateNote: "One aggregate line still to itemize",
  amount: "Amount",
  appraisal: "Appraisal",
  auctioneer: "Auctioneer",
  author: "Recorded by",
  bidAboveCeiling: "This bid is above the group ceiling.",
  bidAmount: "Bid",
  bidLimit: "Bid limit",
  bidStatus: "Status",
  bids: "My bids",
  board: "Board",
  breakEvenNote: "Calculations on hypotheses. They are limits, not advice.",
  breakEvenTitle: "Break-even points",
  buyerDebts: "Debts the buyer pays",
  calculationPending: "Not calculated",
  cashBeforeSale: "Cash before sale",
  ceiling: "Group ceiling",
  checkTheForm: "Check the form",
  checklist: "Diligence checklist",
  cities: "Cities, separated by commas",
  city: "City",
  commissionRule: "Commission rule",
  confirmBid: "Record the placed bid",
  costRise: "Costs can rise",
  costSheet: "Cost sheet",
  coveredAssumptions: "Assumptions covered",
  createGroup: "Create the group",
  crossOriginRefused: "Cross-origin requests cannot change data.",
  dealTerms: "Purchase structure and exit rule",
  debtKind: "Kind of debt",
  debtList: "Debts",
  debtPayer: "Who pays, a hypothesis until a lawyer reviews it",
  debtStatus: "Status",
  debtYear: "Year",
  decisionRules: "Decision rules",
  declaredDebts: "Debts the notice declares",
  description: "Description",
  discount: "Discount",
  district: "District",
  documents: "Documents",
  dossier: "Dossier",
  downloadCosts: "Download the cost sheet",
  email: "E-mail",
  emptyActivity: "Nothing happened on its own yet.",
  emptyBids: "No bids recorded yet.",
  emptyDebts: "No debt recorded yet.",
  emptyGroups: "Start a group to track lots with your partners.",
  emptyOpportunities: "No lots yet. Import the CAIXA list of a state or add a lot by hand.",
  emptyReviews: "No review recorded yet.",
  evidence: "Evidence",
  exitRule: "Rule for leaving before the sale",
  fgtsAcceptance: "FGTS",
  fieldHistory: "Every version of this value",
  financingAcceptance: "Financing",
  fine: "Fine",
  formula: "Formula",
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
  kinds: "Property kinds",
  label: "Label",
  latestListMissing: "Not in the latest list",
  limitingMember: "Limits the group",
  link: "Link",
  locationPending: "Location pending",
  lotFacts: "Lot values and their evidence",
  lotPage: "Lot",
  maximumContribution: "Maximum contribution",
  maximumPrice: "Maximum price",
  members: "Members",
  metric: "Metric",
  minimumDiscount: "Minimum discount",
  missingInput: "Not calculated, missing",
  missingPageHelp: "This page does not exist or belongs to another group.",
  missingPageTitle: "Not here",
  monthsToSale: "Months to sale",
  move: "Move",
  neededReviews: "Reviews this lot needs",
  needsLawyer: "Needs a lawyer",
  nextStage: "Next auction stage",
  note: "Note",
  noticeLink: "Auction notice link",
  occupancy: "Declared occupancy",
  opportunities: "Opportunities",
  paymentRules: "Payment rules",
  plannedBid: "Planned bid",
  pocketBidLimit: "Pocket bid limit",
  pocketCeiling: "Pocket ceiling",
  price: "Price",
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
  rate: "Rate",
  reason: "Reason",
  record: "Record",
  recordDebt: "Record the debt",
  recordReview: "Record the review",
  referenceDate: "Reference date",
  registrationNumber: "Registration number",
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
  saleDrop: "Sale price can fall",
  salePrice: "Sale price",
  saleTerms: "Sale terms",
  saleTypes: "Sale types",
  save: "Save",
  savedSearch: "Saved search",
  scenario: "Scenario",
  scope: "Scope and conclusion",
  sensitivity: "Sensitivity",
  shareMode: "Shares",
  shortfall: "Missing",
  signInHelp: "Sign in through Cloudflare Access to use Knockdown.",
  signInTitle: "Sign in",
  signOut: "Sign out",
  simulate: "Try this bid",
  skipLink: "Skip to content",
  source: "Source",
  sourceLink: "Source link",
  stageDate: "Date of stage",
  stagePrice: "Minimum price",
  states: "States, separated by commas",
  targetProfit: "Target profit",
  tasks: "Open tasks",
  theme: "Theme",
  timing: "Paid",
  total: "Total",
  totalCost: "Total cost",
  triage: "Triage",
  triageAnalyze: "Analyze",
  triageDiscard: "Discard",
  undo: "Undo",
  value: "Value",
  vote: "Vote",
  voteAgainst: "Against",
  voteFor: "For",
  waitingFor: "Waiting for",
  waitingForReview: "Waiting for a review",
} as const;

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
    case ActivityKind.DAILY_RUN: {
      return "Checked every card";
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
