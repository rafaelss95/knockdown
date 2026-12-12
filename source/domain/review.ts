import type { SaleType } from '#source/domain/diligence';
import { isCalendarDate } from '#source/domain/calendar';
import { checklist, ChecklistItem } from '#source/domain/diligence';

export enum DealAssumption {
  DEBT_PAYER = 'debt-payer',
  INCOME_TAX_RATE = 'income-tax-rate',
  PURCHASE_STRUCTURE = 'purchase-structure',
  RENOVATION_COST = 'renovation-cost',
}

export enum Profession {
  ACCOUNTANT = 'accountant',
  ENGINEER = 'engineer',
  LAWYER = 'lawyer',
}

export enum ReviewProblem {
  PROFESSIONAL_NAME = 'professional-name',
  REGISTRATION_NUMBER = 'registration-number',
  REVIEW_DATE = 'review-date',
  SCOPE = 'scope',
  SUBJECTS = 'subjects',
}

export function allReviewSubjects(): ReviewSubject[] {
  return [Object.values(ChecklistItem), Object.values(DealAssumption)].flat();
}

export function isDealAssumption(subject: ReviewSubject): subject is DealAssumption {
  return Object.values(DealAssumption).some((assumption) => assumption === subject);
}

export function professionFor(subject: ReviewSubject): Profession {
  if (!isDealAssumption(subject)) {
    return Profession.LAWYER;
  }
  switch (subject) {
    case DealAssumption.DEBT_PAYER:
      return Profession.LAWYER;
    case DealAssumption.INCOME_TAX_RATE:
      return Profession.ACCOUNTANT;
    case DealAssumption.PURCHASE_STRUCTURE:
      return Profession.LAWYER;
    case DealAssumption.RENOVATION_COST:
      return Profession.ENGINEER;
  }
}

export function reviewSubjects(saleType: SaleType | null): ReviewSubject[] {
  return [lawyerItems(saleType), Object.values(DealAssumption)].flat();
}

export function neededReviews(facts: ReviewFacts): ReviewSubject[] {
  const subjects: ReviewSubject[] = lawyerItems(facts.saleType);
  if (facts.hasDebts) {
    subjects.push(DealAssumption.DEBT_PAYER);
  }
  if (facts.hasGroupStructure) {
    subjects.push(DealAssumption.PURCHASE_STRUCTURE);
  }
  if (facts.hasIncomeTaxRate) {
    subjects.push(DealAssumption.INCOME_TAX_RATE);
  }
  return subjects;
}

export function uncoveredSubjects(
  needed: readonly ReviewSubject[],
  reviews: readonly ProfessionalReview[],
): ReviewSubject[] {
  const covered = new Set(reviews.flatMap((review) => review.subjects));
  return needed.filter((subject) => !covered.has(subject));
}

export function professionsToAsk(uncovered: readonly ReviewSubject[]): Profession[] {
  const professions = new Set(uncovered.map((subject) => professionFor(subject)));
  return Object.values(Profession).filter((profession) => professions.has(profession));
}

export function reviewProblems(
  review: ProfessionalReview,
  allowed: readonly ReviewSubject[],
): ReviewProblem[] {
  const problems: ReviewProblem[] = [];
  if (review.professionalName.trim().length === 0) {
    problems.push(ReviewProblem.PROFESSIONAL_NAME);
  }
  if (review.registrationNumber.trim().length === 0) {
    problems.push(ReviewProblem.REGISTRATION_NUMBER);
  }
  if (!isCalendarDate(review.reviewedOn)) {
    problems.push(ReviewProblem.REVIEW_DATE);
  }
  if (review.scope.trim().length === 0) {
    problems.push(ReviewProblem.SCOPE);
  }
  const isEverySubjectAllowed = review.subjects.every(
    (subject) => allowed.includes(subject) && professionFor(subject) === review.profession,
  );
  if (!isEverySubjectAllowed) {
    problems.push(ReviewProblem.SUBJECTS);
  }
  return problems;
}

function lawyerItems(saleType: SaleType | null): ReviewSubject[] {
  const items: ReviewSubject[] = [];
  for (const entry of saleType == null ? [] : checklist(saleType)) {
    if (!entry.needsLawyer) {
      continue;
    }
    items.push(entry.item);
  }
  return items;
}

export type ProfessionalReview = {
  readonly profession: Profession;
  readonly professionalName: string;
  readonly registrationNumber: string;
  readonly reviewedOn: string;
  readonly scope: string;
  readonly subjects: readonly ReviewSubject[];
};

export type ReviewFacts = {
  readonly hasDebts: boolean;
  readonly hasGroupStructure: boolean;
  readonly hasIncomeTaxRate: boolean;
  readonly saleType: SaleType | null;
};

export type ReviewOption = { readonly profession: Profession; readonly subject: ReviewSubject };

export type ReviewSubject = ChecklistItem | DealAssumption;
