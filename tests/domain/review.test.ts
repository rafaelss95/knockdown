import { expect, test } from 'vitest';
import type { ProfessionalReview } from '#source/domain/review.ts';
import { ChecklistItem, SaleType } from '#source/domain/diligence.ts';
import {
  allReviewSubjects,
  DealAssumption,
  isDealAssumption,
  neededReviews,
  Profession,
  professionFor,
  professionsToAsk,
  ReviewProblem,
  reviewProblems,
  reviewSubjects,
  uncoveredSubjects,
} from '#source/domain/review.ts';

function lawyerReview(overrides: Partial<ProfessionalReview> = {}): ProfessionalReview {
  return {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/SE 1234',
    reviewedOn: '2026-12-08',
    scope: 'Read the notice and the property record. No lien survives the sale.',
    subjects: [ChecklistItem.LIENS],
    ...overrides,
  };
}

test('asks a lawyer for every legal item, the structure, and an accountant for the tax', () => {
  expect(
    neededReviews({
      hasDebts: true,
      hasGroupStructure: true,
      hasIncomeTaxRate: true,
      saleType: SaleType.JUDICIAL,
    }),
  ).toEqual([
    ChecklistItem.LIENS,
    ChecklistItem.APPEAL_RISK,
    ChecklistItem.COURT_CASE,
    ChecklistItem.DEBT_RESPONSIBILITY,
    ChecklistItem.POSSESSION_ORDER,
    DealAssumption.DEBT_PAYER,
    DealAssumption.PURCHASE_STRUCTURE,
    DealAssumption.INCOME_TAX_RATE,
  ]);
  expect(
    neededReviews({
      hasDebts: false,
      hasGroupStructure: false,
      hasIncomeTaxRate: false,
      saleType: null,
    }),
  ).toEqual([]);
});

test('offers the legal items of the sale type and every deal assumption', () => {
  expect(reviewSubjects(SaleType.EXTRAJUDICIAL)).toEqual([
    ChecklistItem.LIENS,
    ChecklistItem.EVICTION_STEPS,
    ChecklistItem.FORMER_OWNER_PREFERENCE,
    DealAssumption.DEBT_PAYER,
    DealAssumption.INCOME_TAX_RATE,
    DealAssumption.PURCHASE_STRUCTURE,
    DealAssumption.RENOVATION_COST,
  ]);
  expect(reviewSubjects(null)).toEqual(Object.values(DealAssumption));
  expect(allReviewSubjects()).toHaveLength(
    Object.values(ChecklistItem).length + Object.values(DealAssumption).length,
  );
});

test('names the profession that reviews each subject', () => {
  expect(allReviewSubjects().filter((subject) => isDealAssumption(subject))).toEqual(
    Object.values(DealAssumption),
  );
  expect(
    [
      ChecklistItem.LIENS,
      DealAssumption.DEBT_PAYER,
      DealAssumption.INCOME_TAX_RATE,
      DealAssumption.PURCHASE_STRUCTURE,
      DealAssumption.RENOVATION_COST,
    ].map((subject) => professionFor(subject)),
  ).toEqual([
    Profession.LAWYER,
    Profession.LAWYER,
    Profession.ACCOUNTANT,
    Profession.LAWYER,
    Profession.ENGINEER,
  ]);
});

test('keeps only the subjects no review covers and the professions to ask', () => {
  const needed = [
    ChecklistItem.LIENS,
    ChecklistItem.EVICTION_STEPS,
    DealAssumption.INCOME_TAX_RATE,
  ];
  const uncovered = uncoveredSubjects(needed, [lawyerReview()]);
  expect(uncovered).toEqual([ChecklistItem.EVICTION_STEPS, DealAssumption.INCOME_TAX_RATE]);
  expect(professionsToAsk(uncovered)).toEqual([Profession.ACCOUNTANT, Profession.LAWYER]);
  expect(professionsToAsk([])).toEqual([]);
});

test('accepts a complete review and names every gap of an incomplete one', () => {
  const allowed = reviewSubjects(SaleType.EXTRAJUDICIAL);
  expect(reviewProblems(lawyerReview(), allowed)).toEqual([]);
  expect(reviewProblems(lawyerReview({ subjects: [] }), allowed)).toEqual([]);
  expect(
    reviewProblems(
      lawyerReview({
        professionalName: ' ',
        registrationNumber: '',
        reviewedOn: '2026-02-30',
        scope: '',
        subjects: [DealAssumption.INCOME_TAX_RATE],
      }),
      allowed,
    ),
  ).toEqual([
    ReviewProblem.PROFESSIONAL_NAME,
    ReviewProblem.REGISTRATION_NUMBER,
    ReviewProblem.REVIEW_DATE,
    ReviewProblem.SCOPE,
    ReviewProblem.SUBJECTS,
  ]);
  expect(
    reviewProblems(
      lawyerReview({ reviewedOn: '08/12/2026', subjects: [ChecklistItem.COURT_CASE] }),
      allowed,
    ),
  ).toEqual([ReviewProblem.REVIEW_DATE, ReviewProblem.SUBJECTS]);
});
