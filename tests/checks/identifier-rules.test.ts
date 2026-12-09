import { expect, test } from "vitest";
import { pageIdentifierProblems } from "#source/checks/identifier-rules.ts";

test("checks the ids of a rendered page against the references in that page", () => {
  const markup = [
    '<main id="content">',
    '<h2 id="bids-title">Bids</h2><section aria-labelledby="bids-title"></section>',
    '<label for="bid-amount">Amount</label><input id="bid-amount" name="amount" />',
    '<div id="ruler"></div>',
    "</main>",
  ].join("\n");
  expect(pageIdentifierProblems("page.html", markup)).toEqual(["page.html gives ruler an id"]);
});
