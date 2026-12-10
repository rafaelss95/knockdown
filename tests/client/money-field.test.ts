import { expect, test } from "vitest";
import { enumValue } from "#source/client/enums.ts";
import { centsToField, parseCents, parseWholeNumber } from "#source/client/format.ts";
import { PaymentMethod } from "#source/domain/bid.ts";

const GROUPED_CENTS = 125_050;
const NEGATIVE_CENTS = -1250;
const ONE_FRACTION_DIGIT_CENTS = 1050;
const TEN_REAIS_IN_CENTS = 1000;
const NEGATIVE_PARTIAL_CENTS = -250;
const WHOLE_NUMBER = 12;

test("reads and writes money fields", () => {
  expect(centsToField(null)).toBe("");
  expect(centsToField(0)).toBe("0,00");
  expect(centsToField(NEGATIVE_CENTS)).toBe("-12,50");
  expect(parseCents(" 1.250,50 ")).toBe(GROUPED_CENTS);
  expect(parseCents("10.5")).toBe(ONE_FRACTION_DIGIT_CENTS);
  expect(parseCents("10")).toBe(TEN_REAIS_IN_CENTS);
  expect(parseCents("-2,5")).toBe(NEGATIVE_PARTIAL_CENTS);
  expect(parseCents("nope")).toBeNull();
  expect(parseWholeNumber(" 12 ")).toBe(WHOLE_NUMBER);
  expect(parseWholeNumber("12a")).toBeNull();
  expect(enumValue(Object.values(PaymentMethod), PaymentMethod.CASH)).toBe(PaymentMethod.CASH);
  expect(enumValue(Object.values(PaymentMethod), "missing")).toBeNull();
});
