import { expect, test } from "vitest";
import type { SaleTerms } from "#source/domain/sale-terms.ts";
import {
  Acceptance,
  emptySaleTerms,
  nextStage,
  Occupancy,
  SaleTermsPart,
  saleTermsChanges,
  SaleTermsProblem,
  saleTermsProblems,
} from "#source/domain/sale-terms.ts";

const FIRST_STAGE_PRICE_IN_CENTS = 13_093_000;
const SECOND_STAGE_PRICE_IN_CENTS = 7_855_678;

function terms(overrides: Partial<SaleTerms> = {}): SaleTerms {
  return {
    ...emptySaleTerms(),
    auctioneer: "Licensed auctioneer",
    stages: [
      { minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS, startsOn: "2026-12-15" },
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsOn: "2026-12-30" },
    ],
    ...overrides,
  };
}

test("starts with nothing confirmed and the occupancy not declared", () => {
  expect(emptySaleTerms()).toMatchObject({
    fgtsAcceptance: Acceptance.PENDING,
    financingAcceptance: Acceptance.PENDING,
    occupancy: Occupancy.UNKNOWN,
    stages: [],
  });
});

test("asks for a source before accepting financing and checks the stages", () => {
  expect(saleTermsProblems(terms())).toEqual([]);
  expect(
    saleTermsProblems(
      terms({
        financingAcceptance: Acceptance.ACCEPTED,
        stages: [
          { minimumPriceInCents: -1, startsOn: "2026-12-30" },
          { minimumPriceInCents: null, startsOn: "2026-12-15" },
          { minimumPriceInCents: null, startsOn: "next week" },
        ],
      }),
    ),
  ).toEqual([
    SaleTermsProblem.ACCEPTANCE_WITHOUT_SOURCE,
    SaleTermsProblem.STAGE_DATE,
    SaleTermsProblem.STAGE_ORDER,
    SaleTermsProblem.STAGE_PRICE,
  ]);
  expect(
    saleTermsProblems(terms({ fgtsAcceptance: Acceptance.REFUSED, source: "Auction notice" })),
  ).toEqual([]);
});

test("finds the next stage on or after a day", () => {
  expect(nextStage(terms(), "2026-12-09")?.startsOn).toBe("2026-12-15");
  expect(nextStage(terms(), "2026-12-15")?.startsOn).toBe("2026-12-15");
  expect(nextStage(terms(), "2026-12-16")?.startsOn).toBe("2026-12-30");
  expect(nextStage(terms(), "2027-01-01")).toBeNull();
});

test("names the parts of the terms that changed", () => {
  expect(saleTermsChanges(terms(), terms())).toEqual([]);
  expect(
    saleTermsChanges(
      terms(),
      terms({ financingAcceptance: Acceptance.REFUSED, paymentRules: "Cash", stages: [] }),
    ),
  ).toEqual([
    SaleTermsPart.FINANCING_ACCEPTANCE,
    SaleTermsPart.PAYMENT_RULES,
    SaleTermsPart.STAGES,
  ]);
  expect(
    saleTermsChanges(emptySaleTerms(), {
      ...emptySaleTerms(),
      auctioneer: "A",
      commissionRule: "B",
      declaredDebts: "C",
      fgtsAcceptance: Acceptance.ACCEPTED,
      occupancy: Occupancy.VACANT,
      source: "D",
    }),
  ).toEqual([
    SaleTermsPart.AUCTIONEER,
    SaleTermsPart.COMMISSION_RULE,
    SaleTermsPart.DECLARED_DEBTS,
    SaleTermsPart.FGTS_ACCEPTANCE,
    SaleTermsPart.OCCUPANCY,
    SaleTermsPart.SOURCE,
  ]);
});
