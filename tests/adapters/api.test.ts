import { expect, test } from "vitest";
import type { Ports } from "#source/application/ports.ts";
import type {
  ApiError,
  BidsView,
  BoardView,
  CreatedGroup,
  GroupLotsView,
  GroupsView,
  SettingsView,
} from "#source/contract/api.ts";
import {
  developmentAuthentication,
  refuseEveryone,
} from "#source/adapters/access/authentication.ts";
import { handleRequest } from "#source/adapters/http/application-handler.ts";
import { HttpStatus } from "#source/adapters/http/responses.ts";
import { importLots } from "#source/application/list-import.ts";
import { DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { sampleLot, testPorts } from "#tests/support/ports.ts";

const ORIGIN = "http://localhost";
const OWNER_EMAIL = "owner@example.test";
const MAXIMUM_PRICE_IN_CENTS = 15_000_000;
const MINIMUM_DISCOUNT_IN_BASIS_POINTS = 3000;
const LOT_COUNT = 3;
const FEED_ENTRY_COUNT = 4;

function apiClient(ports: Ports, email: string | null = OWNER_EMAIL): ApiClient {
  const dependencies = {
    authenticate: email == null ? refuseEveryone() : developmentAuthentication(email),
    ports,
  };
  return {
    get: async (path) => handleRequest(new Request(`${ORIGIN}${path}`), dependencies),
    post: async (path, body, origin = ORIGIN) =>
      handleRequest(
        new Request(`${ORIGIN}${path}`, {
          body: typeof body === "string" ? body : JSON.stringify(body),
          headers: { "Content-Type": "application/json", Origin: origin },
          method: "POST",
        }),
        dependencies,
      ),
  };
}

async function jsonOf<T>(pending: Promise<Response>): Promise<T> {
  const response = await pending;
  const body: T = await response.json();
  return body;
}

async function newGroupPath(client: ApiClient): Promise<string> {
  const created = await jsonOf<CreatedGroup>(client.post("/api/groups", { name: "Partners" }));
  return `/api/groups/${created.group.id}`;
}

test("answers every refused API request with JSON problems", async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const signedOut = await apiClient(ports, null).get("/api/groups");
  expect(signedOut.status).toBe(HttpStatus.UNAUTHORIZED);
  await expect(signedOut.json()).resolves.toEqual({ problems: ["signed-out"] });
  const foreign = await client.post("/api/groups", { name: "x" }, "https://evil.example.test");
  expect(foreign.status).toBe(HttpStatus.FORBIDDEN);
  await expect(foreign.json()).resolves.toEqual({ problems: ["cross-origin"] });
  const unknown = await client.get("/api/nowhere");
  expect(unknown.status).toBe(HttpStatus.MISSING);
  await expect(unknown.json()).resolves.toEqual({ problems: ["missing"] });
  for (const body of ["not json", "[]", JSON.stringify({ name: 1 })]) {
    const broken = await client.post("/api/groups", body);
    expect(broken.status).toBe(HttpStatus.BAD_REQUEST);
    const error: ApiError = await broken.json();
    expect(error.problems).toEqual(["request-body"]);
  }
  const blank = await client.post("/api/groups", { name: " " });
  await expect(blank.json()).resolves.toEqual({ problems: ["name"] });
  const groupPath = await newGroupPath(client);
  const stranger = await apiClient(ports, "stranger@example.test").get(groupPath);
  expect(stranger.status).toBe(HttpStatus.MISSING);
});

test("creates a group and lists it with the person who asked", async () => {
  const client = apiClient(testPorts());
  const created = await client.post("/api/groups", { name: " Partners " });
  expect(created.status).toBe(HttpStatus.CREATED);
  const { group }: CreatedGroup = await created.json();
  expect(group.name).toBe("Partners");
  const listed = await jsonOf<GroupsView>(client.get("/api/groups"));
  expect(listed.groups.map((item) => item.id)).toEqual([group.id]);
  expect(listed.person.email).toBe(OWNER_EMAIL);
});

test("reads the lots of a group with the filters, the page, and the feed", async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const groupId = groupPath.replace("/api/groups/", "");
  const owner = await ports.people.findByEmail(OWNER_EMAIL);
  if (owner == null) {
    throw new RangeError("missing owner");
  }
  await importLots(
    ports,
    owner,
    groupId,
    [
      sampleLot(),
      sampleLot({ kind: PropertyKind.HOUSE, sourceIdentifier: "8444400000002" }),
      sampleLot({ sourceIdentifier: "8444400000003" }),
    ],
    "list.csv",
  );
  const response = await client.get(`${groupPath}?kind=house&page=9`);
  expect(response.status).toBe(HttpStatus.OK);
  const view: GroupLotsView = await response.json();
  expect(view.group.id).toBe(groupId);
  expect(view.list.filter).toEqual({
    city: "",
    column: null,
    isAwaitingMyVote: false,
    kind: PropertyKind.HOUSE,
  });
  expect(view.list.matchCount).toBe(1);
  expect(view.list.totalCount).toBe(LOT_COUNT);
  expect(view.list.page).toMatchObject({ pageCount: 1, pageNumber: 1 });
  expect(view.list.page.items.map((item) => item.opportunity.lot.kind)).toEqual([
    PropertyKind.HOUSE,
  ]);
  expect(view.feed).toHaveLength(FEED_ENTRY_COUNT);
  const board = await jsonOf<BoardView>(client.get(`${groupPath}/board`));
  expect(board.items).toHaveLength(LOT_COUNT);
  const bids = await jsonOf<BidsView>(client.get(`${groupPath}/bids`));
  expect(bids.bids).toEqual([]);
});

test("changes the members, the saved search, and a decision rule", async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const before = await jsonOf<SettingsView>(client.get(`${groupPath}/settings`));
  expect(before.details.members.map((person) => person.email)).toEqual([OWNER_EMAIL]);
  expect(before.metrics).toBeDefined();
  const joined = await jsonOf<SettingsView>(
    client.post(`${groupPath}/members`, { email: "second@example.test" }),
  );
  expect(joined.details.members.map((person) => person.email)).toContain("second@example.test");
  const searched = await jsonOf<SettingsView>(
    client.post(`${groupPath}/search`, {
      cities: ["Aracaju", " "],
      kinds: [PropertyKind.APARTMENT],
      maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
      minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
      saleTypes: [SaleType.DIRECT_SALE],
      states: ["se", ""],
    }),
  );
  expect(searched.details.group.savedSearch).toEqual({
    cities: ["Aracaju"],
    kinds: [PropertyKind.APARTMENT],
    maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
    minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
    saleTypes: [SaleType.DIRECT_SALE],
    states: ["SE"],
  });
  const ruled = await jsonOf<SettingsView>(
    client.post(`${groupPath}/rules`, {
      rule: DecisionRule.EVERYONE,
      subject: DecisionSubject.TRIAGE,
    }),
  );
  expect(ruled.details.rules).toContainEqual({
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  const badRule = await client.post(`${groupPath}/rules`, { rule: "dice", subject: "triage" });
  await expect(badRule.json()).resolves.toEqual({ problems: ["rule"] });
  const badKind = await client.post(`${groupPath}/search`, { kinds: ["castle"] });
  await expect(badKind.json()).resolves.toEqual({ problems: ["request-body"] });
  const badPrice = await client.post(`${groupPath}/search`, { maximumPriceInCents: 1.5 });
  await expect(badPrice.json()).resolves.toEqual({ problems: ["request-body"] });
  const badCities = await client.post(`${groupPath}/search`, { cities: "Aracaju" });
  await expect(badCities.json()).resolves.toEqual({ problems: ["request-body"] });
  const badCity = await client.post(`${groupPath}/search`, { cities: [1] });
  await expect(badCity.json()).resolves.toEqual({ problems: ["request-body"] });
});

type ApiClient = {
  get: (path: string) => Promise<Response>;
  post: (path: string, body: unknown, origin?: string) => Promise<Response>;
};
