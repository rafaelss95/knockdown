import type { SaleType } from "#source/domain/diligence.ts";
import { checklist, ChecklistItem } from "#source/domain/diligence.ts";

export enum DealAssumption {
  INCOME_TAX_RATE = "income-tax-rate",
  PURCHASE_STRUCTURE = "purchase-structure",
  RENOVATION_COST = "renovation-cost",
}

export enum Profession {
  ACCOUNTANT = "accountant",
  ENGINEER = "engineer",
  LAWYER = "lawyer",
}

export enum ReviewProblem {
  PROFESSIONAL_NAME = "professional-name",
  REGISTRATION_NUMBER = "registration-number",
  REVIEW_DATE = "review-date",
  SCOPE = "scope",
  SUBJECTS = "subjects",
}

const calendarDatePattern = /^\d{4}-\d{2}-\d{2}$/u;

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
    case DealAssumption.INCOME_TAX_RATE: {
      return Profession.ACCOUNTANT;
    }
    case DealAssumption.PURCHASE_STRUCTURE: {
      return Profession.LAWYER;
    }
    case DealAssumption.RENOVATION_COST: {
      return Profession.ENGINEER;
    }
  }
}

export function reviewSubjects(saleType: SaleType | null): ReviewSubject[] {
  return [lawyerItems(saleType), Object.values(DealAssumption)].flat();
}

export function neededReviews(facts: ReviewFacts): ReviewSubject[] {
  const subjects: ReviewSubject[] = lawyerItems(facts.saleType);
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

function isCalendarDate(text: string): boolean {
  if (!calendarDatePattern.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export type ProfessionalReview = {
  profession: Profession;
  professionalName: string;
  registrationNumber: string;
  reviewedOn: string;
  scope: string;
  subjects: readonly ReviewSubject[];
};

export type ReviewFacts = {
  hasGroupStructure: boolean;
  hasIncomeTaxRate: boolean;
  saleType: SaleType | null;
};

export type ReviewSubject = ChecklistItem | DealAssumption;
