import { expect, test } from "vitest";
import { importLots } from "#source/application/list-import.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { saveSaleTerms } from "#source/application/sale-terms.ts";
import { showLot } from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { Acceptance, emptySaleTerms, SaleTermsProblem } from "#source/domain/sale-terms.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";

const STAGE_PRICE_IN_CENTS = 7_855_678;
const LOWER_STAGE_PRICE_IN_CENTS = 7_000_000;
const FEED_LENGTH = 20;

test("records the sale terms of a lot and shows the next auction stage", async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ["owner@example.test"]);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? "";
  const empty = await showLot(ports, owner, id, null);
  expect(empty.saleTerms).toEqual(emptySaleTerms());
  expect(empty.upcomingStage).toBeNull();
  const saved = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    auctioneer: " Licensed auctioneer ",
    financingAcceptance: Acceptance.REFUSED,
    source: " Auction notice ",
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsOn: "2026-12-30" }],
  });
  expect(saved).toMatchObject({ auctioneer: "Licensed auctioneer", source: "Auction notice" });
  const view = await showLot(ports, owner, id, null);
  expect(view.saleTerms).toEqual(saved);
  expect(view.upcomingStage).toEqual({
    minimumPriceInCents: STAGE_PRICE_IN_CENTS,
    startsOn: "2026-12-30",
  });
  await expect(saveSaleTerms(ports, owner, id, { ...saved, source: "" })).rejects.toThrow(
    new ValidationError([SaleTermsProblem.ACCEPTANCE_WITHOUT_SOURCE]),
  );
  await saveSaleTerms(ports, owner, id, saved);
  const activities = await ports.activities.recent(group.id, FEED_LENGTH);
  expect(
    activities
      .filter((activity) => activity.kind === ActivityKind.SALE_TERMS_CHANGED)
      .map((activity) => activity.detail),
  ).toEqual([{ parts: "auctioneer financing-acceptance source stages" }]);
});

test("keeps every version of the sale terms with its source, author, and time", async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ["owner@example.test"]);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? "";
  const first = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    source: "Auction notice",
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsOn: "2026-12-30" }],
  });
  await saveSaleTerms(ports, owner, id, first);
  await saveSaleTerms(ports, owner, id, {
    ...first,
    source: "Notice addendum",
    stages: [{ minimumPriceInCents: LOWER_STAGE_PRICE_IN_CENTS, startsOn: "2026-12-30" }],
  });
  const view = await showLot(ports, owner, id, null);
  expect(
    view.saleTermsHistory.map((version) => ({
      author: version.authorName,
      price: version.terms.stages[0]?.minimumPriceInCents,
      source: version.terms.source,
    })),
  ).toEqual([
    { author: owner.displayName, price: STAGE_PRICE_IN_CENTS, source: "Auction notice" },
    { author: owner.displayName, price: LOWER_STAGE_PRICE_IN_CENTS, source: "Notice addendum" },
  ]);
  const [older, newer] = view.saleTermsHistory.map((version) => Date.parse(version.createdAt));
  expect(older).toBeLessThan(newer ?? 0);
});
