import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { runDailyJob } from '#source/application/funnel-automation';
import { importHistorySchema } from '#source/application/import-history';
import { emptyListFilter } from '#source/application/list-filter';
import { selectionResultSchema } from '#source/application/lot-archive';
import { openSearch, saveSearch } from '#source/application/people';
import {
  apiErrorSchema,
  bidsViewSchema,
  createdGroupSchema,
  funnelViewSchema,
  groupLotsViewSchema,
  groupsViewSchema,
  settingsViewSchema,
  settleViewSchema,
} from '#source/contract/api';
import { ActivityKind } from '#source/domain/activity';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { apiClient, joinGroup, jsonBody, jsonOf, newGroupPath } from '#tests/support/api-client';
import { SAMPLE_CITY, SAMPLE_GROUP_NAME, SAMPLE_NEIGHBORHOOD } from '#tests/support/fake';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { anyText } from '#tests/support/matchers';
import { sampleLot, testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const OWNER_EMAIL = 'owner@example.test';
const MAXIMUM_PRICE_IN_CENTS = 15_000_000;
const MINIMUM_DISCOUNT_IN_BASIS_POINTS = 3000;
const LOT_COUNT = 3;
const APPRAISAL_SHARE_IN_BASIS_POINTS = 8500;
const ASSUMED_MONTHS_TO_SALE = 12;
const TARGET_RETURN_IN_BASIS_POINTS = 2000;

async function ownedGroup(): Promise<OwnedGroup> {
  const { group, owner, ports } = await ownerGroup();
  const groupPath = `/api/groups/${group.id}`;
  return { client: apiClient(ports), groupId: group.id, groupPath, owner, ports };
}

test('answers every refused API request with JSON problems', async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const signedOut = await apiClient(ports, null).get('/api/groups');
  expect(signedOut.status).toBe(HttpResponseStatus.UNAUTHORIZED);
  await expect(signedOut.json()).resolves.toStrictEqual({ problems: ['signed-out'] });
  const foreign = await client.post('/api/groups', { name: 'x' }, 'https://evil.example.test');
  expect(foreign.status).toBe(HttpResponseStatus.FORBIDDEN);
  await expect(foreign.json()).resolves.toStrictEqual({ problems: ['cross-origin'] });
  const unknown = await client.get('/api/nowhere');
  expect(unknown.status).toBe(HttpResponseStatus.MISSING);
  await expect(unknown.json()).resolves.toStrictEqual({ problems: ['missing'] });
  for (const body of ['not json', '[]', JSON.stringify({ name: 1 })]) {
    const broken = await client.post('/api/groups', body);
    expect(broken.status).toBe(HttpResponseStatus.BAD_REQUEST);
    const error = await jsonBody(apiErrorSchema, broken);
    expect(error.problems).toStrictEqual(['request-body']);
  }
  const blank = await client.post('/api/groups', { name: ' ' });
  await expect(blank.json()).resolves.toStrictEqual({ problems: ['group-name'] });
});

test('creates a group and lists it with the person who asked', async () => {
  const client = apiClient(testPorts());
  const created = await client.post('/api/groups', { name: ` ${SAMPLE_GROUP_NAME} ` });
  expect(created.status).toBe(HttpResponseStatus.CREATED);
  const { group } = await jsonOf(createdGroupSchema, Promise.resolve(created));
  expect(group.name).toBe(SAMPLE_GROUP_NAME);
  const listed = await jsonOf(groupsViewSchema, client.get('/api/groups'));
  expect(listed.groups.map((item) => item.id)).toStrictEqual([group.id]);
  expect(listed.person.email).toBe(OWNER_EMAIL);
});

test('reads the lots of a group with the filters and the page', async () => {
  const { client, groupId, groupPath } = await groupWithHouse();
  const response = await client.get(`${groupPath}?kind=house&page=9`);
  expect(response.status).toBe(HttpResponseStatus.OK);
  const view = await jsonBody(groupLotsViewSchema, response);
  expect(view.group.id).toBe(groupId);
  expect(view.list.filter).toStrictEqual({
    ...emptyListFilter(),
    kinds: [PropertyKind.HOUSE],
    statuses: [],
  });
  expect(view.list.totalCount).toBe(LOT_COUNT);
  expect(view.list.page).toMatchObject({ pageCount: 1, pageNumber: 1 });
  expect(view.list.page.items.map((item) => item.opportunity.lot.kind)).toStrictEqual([
    PropertyKind.HOUSE,
  ]);
  const funnel = await jsonOf(funnelViewSchema, client.get(`${groupPath}/funnel`));
  expect(funnel.items).toHaveLength(LOT_COUNT);
  const bids = await jsonOf(bidsViewSchema, client.get(`${groupPath}/bids`));
  expect(bids.bids).toStrictEqual([]);
});

test('archives a lot, lists it apart, and restores it', async () => {
  const { client, groupPath } = await groupWithHouse();
  const view = await jsonOf(groupLotsViewSchema, client.get(`${groupPath}?kind=house`));
  const [house] = view.list.page.items;
  const houseId = required(house?.opportunity.id);
  await expect(
    jsonOf(
      selectionResultSchema,
      client.post(`${groupPath}/archive`, { opportunityIds: [houseId] }),
    ),
  ).resolves.toStrictEqual({ changedCount: 1, keptCount: 0 });
  const active = await jsonOf(groupLotsViewSchema, client.get(`${groupPath}?status=active`));
  expect(active.list.page.items).toHaveLength(LOT_COUNT - 1);
  expect(active.archivedCount).toBe(1);
  const every = await jsonOf(groupLotsViewSchema, client.get(groupPath));
  expect(every.list.page.items).toHaveLength(LOT_COUNT);
  const archived = await jsonOf(groupLotsViewSchema, client.get(`${groupPath}?status=archived`));
  expect(archived.list.totalCount).toBe(LOT_COUNT - 1);
  expect(archived.list.page.items.map((item) => [item.opportunity.id, item.archive])).toStrictEqual(
    [[houseId, { archivedAt: anyText(), archivedByName: 'owner' }]],
  );
  const funnelLeft = await jsonOf(funnelViewSchema, client.get(`${groupPath}/funnel`));
  expect(funnelLeft.items).toHaveLength(LOT_COUNT - 1);
  await expect(
    jsonOf(
      selectionResultSchema,
      client.post(`${groupPath}/restore`, { opportunityIds: [houseId] }),
    ),
  ).resolves.toStrictEqual({ changedCount: 1, keptCount: 0 });
  const restored = await jsonOf(groupLotsViewSchema, client.get(groupPath));
  expect(restored.list.page.items).toHaveLength(LOT_COUNT);
});

test('answers the import history of a group without its lots', async () => {
  const { client, groupId, groupPath, owner, ports } = await ownedGroup();
  const empty = await jsonOf(importHistorySchema, client.get(`${groupPath}/import`));
  expect(empty).toStrictEqual({ fileIds: [], lastCheck: null, runs: [], states: [] });
  await importLots(ports, owner, groupId, { lots: [sampleLot()], origin: 'first.csv' });
  await importLots(ports, owner, groupId, { lots: [sampleLot()], origin: 'second.csv' });
  await saveSearch(ports, owner, groupId, { ...openSearch(), states: ['TO'] });
  await runDailyJob(ports);
  const history = await jsonOf(importHistorySchema, client.get(`${groupPath}/import`));
  expect(history.runs.map((run) => run.detail.origin)).toStrictEqual(['second.csv', 'first.csv']);
  expect(history.lastCheck).toMatchObject({
    detail: { state: 'TO' },
    kind: ActivityKind.LIST_CHECKED,
  });
  expect(history.states).toStrictEqual(['TO']);
  const stranger = await apiClient(ports, 'stranger@example.test').get(`${groupPath}/import`);
  expect(stranger.status).toBe(HttpResponseStatus.MISSING);
});

test('saves the group assumptions and refuses a negative one', async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const saved = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/assumptions`, {
      appraisalShareInBasisPoints: APPRAISAL_SHARE_IN_BASIS_POINTS,
      cityPrices: [
        {
          city: SAMPLE_CITY,
          neighborhood: SAMPLE_NEIGHBORHOOD,
          pricePerSquareMeterInCents: 1,
          state: 'TO',
        },
        { city: SAMPLE_CITY, pricePerSquareMeterInCents: 1, state: 'TO' },
      ],
      monthsToSale: ASSUMED_MONTHS_TO_SALE,
      targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
    }),
  );
  expect(
    saved.details.group.assumptions.cityPrices.map((price) => price.neighborhood),
  ).toStrictEqual([SAMPLE_NEIGHBORHOOD, '']);
  expect(saved.details.group.assumptions).toMatchObject({
    appraisalShareInBasisPoints: APPRAISAL_SHARE_IN_BASIS_POINTS,
    brokerageInBasisPoints: null,
    monthsToSale: ASSUMED_MONTHS_TO_SALE,
    targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
  });
  const negative = await client.post(`${groupPath}/assumptions`, { monthsToSale: -1 });
  await expect(negative.json()).resolves.toStrictEqual({ problems: ['amount'] });
  await expect(
    jsonOf(settleViewSchema, client.post(`${groupPath}/settle`, {})),
  ).resolves.toStrictEqual({ moved: 0 });
});

test('invites a member who joins the group', async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const before = await jsonOf(settingsViewSchema, client.get(`${groupPath}/settings`));
  expect(before.details.members.map((person) => person.email)).toStrictEqual([OWNER_EMAIL]);
  expect(before.metrics).toBeDefined();
  const invited = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/invitations`, { email: 'second@example.test' }),
  );
  expect(invited.invitations.map((invitation) => invitation.email)).toStrictEqual([
    'second@example.test',
  ]);
  await joinGroup(ports, groupPath, 'second@example.test');
  const joined = await jsonOf(settingsViewSchema, client.get(`${groupPath}/settings`));
  expect(joined.details.members.map((person) => person.email)).toContain('second@example.test');
  expect(joined.invitations).toStrictEqual([]);
});

test('changes the saved search and refuses one it cannot read', async () => {
  const client = apiClient(testPorts());
  const groupPath = await newGroupPath(client);
  const searched = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/search`, {
      cities: [SAMPLE_CITY, ' '],
      kinds: [PropertyKind.APARTMENT],
      maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
      minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
      saleTypes: [SaleType.DIRECT_SALE],
      states: ['to', ''],
    }),
  );
  expect(searched.details.group.savedSearch).toStrictEqual({
    cities: [SAMPLE_CITY],
    kinds: [PropertyKind.APARTMENT],
    maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
    minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
    saleTypes: [SaleType.DIRECT_SALE],
    states: ['TO'],
  });
  const badKind = await client.post(`${groupPath}/search`, { kinds: ['castle'] });
  await expect(badKind.json()).resolves.toStrictEqual({ problems: ['request-body'] });
  const badPrice = await client.post(`${groupPath}/search`, { maximumPriceInCents: 1.5 });
  await expect(badPrice.json()).resolves.toStrictEqual({ problems: ['request-body'] });
  const badCities = await client.post(`${groupPath}/search`, { cities: SAMPLE_CITY });
  await expect(badCities.json()).resolves.toStrictEqual({ problems: ['request-body'] });
  const badCity = await client.post(`${groupPath}/search`, { cities: [1] });
  await expect(badCity.json()).resolves.toStrictEqual({ problems: ['request-body'] });
});

test('changes a decision rule', async () => {
  const client = apiClient(testPorts());
  const groupPath = await newGroupPath(client);
  const ruled = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/rules`, {
      rule: DecisionRule.EVERYONE,
      subject: DecisionSubject.TRIAGE,
    }),
  );
  expect(ruled.details.rules).toContainEqual({
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  const badRule = await client.post(`${groupPath}/rules`, { rule: 'dice', subject: 'triage' });
  await expect(badRule.json()).resolves.toStrictEqual({ problems: ['rule'] });
});

async function groupWithHouse(): Promise<OwnedGroup> {
  const setup = await ownedGroup();
  await importLots(setup.ports, setup.owner, setup.groupId, {
    lots: [
      sampleLot(),
      sampleLot({ kind: PropertyKind.HOUSE, sourceIdentifier: '2000000000002' }),
      sampleLot({ sourceIdentifier: '2000000000003' }),
    ],
    origin: 'list.csv',
  });
  return setup;
}

type OwnedGroup = {
  client: ReturnType<typeof apiClient>;
  groupId: string;
  groupPath: string;
  owner: Person;
  ports: Ports;
};
