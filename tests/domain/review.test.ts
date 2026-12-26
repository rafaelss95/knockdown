import { expect, test } from 'vitest';
import { ChecklistItem, SaleType } from '#source/domain/diligence';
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
} from '#source/domain/review';
import { lawyerReview } from '#tests/support/sample-review';

test('asks a lawyer for every legal item, the structure, and an accountant for the tax', () => {
  expect(
    neededReviews({
      hasDebts: true,
      hasGroupStructure: true,
      hasIncomeTaxRate: true,
      saleType: SaleType.JUDICIAL,
    }),
  ).toStrictEqual([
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
  ).toStrictEqual([]);
});

test('offers the legal items of the sale type and every deal assumption', () => {
  expect(reviewSubjects(SaleType.EXTRAJUDICIAL)).toStrictEqual([
    ChecklistItem.LIENS,
    ChecklistItem.EVICTION_STEPS,
    ChecklistItem.FORMER_OWNER_PREFERENCE,
    DealAssumption.DEBT_PAYER,
    DealAssumption.INCOME_TAX_RATE,
    DealAssumption.PURCHASE_STRUCTURE,
    DealAssumption.RENOVATION_COST,
  ]);
  expect(reviewSubjects(null)).toStrictEqual(Object.values(DealAssumption));
  expect(allReviewSubjects()).toHaveLength(
    Object.values(ChecklistItem).length + Object.values(DealAssumption).length,
  );
});

test('names the profession that reviews each subject', () => {
  expect(allReviewSubjects().filter((subject) => isDealAssumption(subject))).toStrictEqual(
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
  ).toStrictEqual([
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
  const uncovered = uncoveredSubjects(needed, [lawyerReview({ subjects: [ChecklistItem.LIENS] })]);
  expect(uncovered).toStrictEqual([ChecklistItem.EVICTION_STEPS, DealAssumption.INCOME_TAX_RATE]);
  expect(professionsToAsk(uncovered)).toStrictEqual([Profession.ACCOUNTANT, Profession.LAWYER]);
  expect(professionsToAsk([])).toStrictEqual([]);
});

test('accepts a complete review and names every gap of an incomplete one', () => {
  const allowed = reviewSubjects(SaleType.EXTRAJUDICIAL);
  expect(reviewProblems(lawyerReview(), allowed)).toStrictEqual([]);
  expect(reviewProblems(lawyerReview({ subjects: [] }), allowed)).toStrictEqual([]);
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
  ).toStrictEqual([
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
  ).toStrictEqual([ReviewProblem.REVIEW_DATE, ReviewProblem.SUBJECTS]);
});
