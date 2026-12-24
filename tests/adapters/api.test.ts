import { expect, test } from 'vitest';
import type { Person, Ports } from '#source/application/ports';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { runDailyJob } from '#source/application/funnel-automation';
import { importHistorySchema } from '#source/application/import-history';
import { emptyListFilter } from '#source/application/list-filter';
import { importLots } from '#source/application/list-import';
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
import { sampleCity, sampleGroupName, sampleNeighborhood } from '#tests/support/fake';
import { anyText } from '#tests/support/matchers';
import { sampleLot, testPorts } from '#tests/support/ports';

const OWNER_EMAIL = 'owner@example.test';
const MAXIMUM_PRICE_IN_CENTS = 15_000_000;
const MINIMUM_DISCOUNT_IN_BASIS_POINTS = 3000;
const LOT_COUNT = 3;
const APPRAISAL_SHARE_IN_BASIS_POINTS = 8500;
const ASSUMED_MONTHS_TO_SALE = 12;
const TARGET_RETURN_IN_BASIS_POINTS = 2000;

async function ownedGroup(): Promise<OwnedGroup> {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await ports.people.findByEmail(OWNER_EMAIL);
  if (owner == null) {
    throw new RangeError('missing owner');
  }
  return { client, groupId, groupPath, owner, ports };
}

test('answers every refused API request with JSON problems', async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const signedOut = await apiClient(ports, null).get('/api/groups');
  expect(signedOut.status).toBe(HttpResponseStatus.UNAUTHORIZED);
  await expect(signedOut.json()).resolves.toEqual({ problems: ['signed-out'] });
  const foreign = await client.post('/api/groups', { name: 'x' }, 'https://evil.example.test');
  expect(foreign.status).toBe(HttpResponseStatus.FORBIDDEN);
  await expect(foreign.json()).resolves.toEqual({ problems: ['cross-origin'] });
  const unknown = await client.get('/api/nowhere');
  expect(unknown.status).toBe(HttpResponseStatus.MISSING);
  await expect(unknown.json()).resolves.toEqual({ problems: ['missing'] });
  for (const body of ['not json', '[]', JSON.stringify({ name: 1 })]) {
    const broken = await client.post('/api/groups', body);
    expect(broken.status).toBe(HttpResponseStatus.BAD_REQUEST);
    const error = await jsonBody(apiErrorSchema, broken);
    expect(error.problems).toEqual(['request-body']);
  }
  const blank = await client.post('/api/groups', { name: ' ' });
  await expect(blank.json()).resolves.toEqual({ problems: ['group-name'] });
  const groupPath = await newGroupPath(client);
  const stranger = await apiClient(ports, 'stranger@example.test').get(groupPath);
  expect(stranger.status).toBe(HttpResponseStatus.MISSING);
});

test('creates a group and lists it with the person who asked', async () => {
  const client = apiClient(testPorts());
  const created = await client.post('/api/groups', { name: ` ${sampleGroupName} ` });
  expect(created.status).toBe(HttpResponseStatus.CREATED);
  const { group } = await jsonOf(createdGroupSchema, Promise.resolve(created));
  expect(group.name).toBe(sampleGroupName);
  const listed = await jsonOf(groupsViewSchema, client.get('/api/groups'));
  expect(listed.groups.map((item) => item.id)).toEqual([group.id]);
  expect(listed.person.email).toBe(OWNER_EMAIL);
});

test('reads the lots of a group with the filters and the page', async () => {
  const { client, groupId, groupPath, owner, ports } = await ownedGroup();
  await importLots(
    ports,
    owner,
    groupId,
    [
      sampleLot(),
      sampleLot({ kind: PropertyKind.HOUSE, sourceIdentifier: '2000000000002' }),
      sampleLot({ sourceIdentifier: '2000000000003' }),
    ],
    'list.csv',
  );
  const response = await client.get(`${groupPath}?kind=house&page=9`);
  expect(response.status).toBe(HttpResponseStatus.OK);
  const view = await jsonBody(groupLotsViewSchema, response);
  expect(view.group.id).toBe(groupId);
  expect(view.list.filter).toEqual({
    ...emptyListFilter(),
    kinds: [PropertyKind.HOUSE],
    statuses: [],
  });
  expect(view.list.matchCount).toBe(1);
  expect(view.list.totalCount).toBe(LOT_COUNT);
  expect(view.list.page).toMatchObject({ pageCount: 1, pageNumber: 1 });
  expect(view.list.page.items.map((item) => item.opportunity.lot.kind)).toEqual([
    PropertyKind.HOUSE,
  ]);
  const funnel = await jsonOf(funnelViewSchema, client.get(`${groupPath}/funnel`));
  expect(funnel.items).toHaveLength(LOT_COUNT);
  const bids = await jsonOf(bidsViewSchema, client.get(`${groupPath}/bids`));
  expect(bids.bids).toEqual([]);
  const [house] = view.list.page.items;
  const houseId = house?.opportunity.id ?? '';
  await expect(
    jsonOf(
      selectionResultSchema,
      client.post(`${groupPath}/archive`, { opportunityIds: [houseId] }),
    ),
  ).resolves.toEqual({ changedCount: 1, keptCount: 0 });
  const active = await jsonOf(groupLotsViewSchema, client.get(`${groupPath}?status=active`));
  expect(active.list.matchCount).toBe(LOT_COUNT - 1);
  expect(active.archivedCount).toBe(1);
  const every = await jsonOf(groupLotsViewSchema, client.get(groupPath));
  expect(every.list.matchCount).toBe(LOT_COUNT);
  const archived = await jsonOf(groupLotsViewSchema, client.get(`${groupPath}?status=archived`));
  expect(archived.list.totalCount).toBe(LOT_COUNT - 1);
  expect(archived.list.page.items.map((item) => [item.opportunity.id, item.archive])).toEqual([
    [houseId, { archivedAt: anyText(), archivedByName: 'owner' }],
  ]);
  const funnelLeft = await jsonOf(funnelViewSchema, client.get(`${groupPath}/funnel`));
  expect(funnelLeft.items).toHaveLength(LOT_COUNT - 1);
  await expect(
    jsonOf(
      selectionResultSchema,
      client.post(`${groupPath}/restore`, { opportunityIds: [houseId] }),
    ),
  ).resolves.toEqual({ changedCount: 1, keptCount: 0 });
  const restored = await jsonOf(groupLotsViewSchema, client.get(groupPath));
  expect(restored.list.matchCount).toBe(LOT_COUNT);
});

test('answers the import history of a group without its lots', async () => {
  const { client, groupId, groupPath, owner, ports } = await ownedGroup();
  const empty = await jsonOf(importHistorySchema, client.get(`${groupPath}/import`));
  expect(empty).toEqual({ fileIds: [], lastCheck: null, runs: [], states: [] });
  await importLots(ports, owner, groupId, [sampleLot()], 'first.csv');
  await importLots(ports, owner, groupId, [sampleLot()], 'second.csv');
  await saveSearch(ports, owner, groupId, { ...openSearch(), states: ['TO'] });
  await runDailyJob(ports);
  const history = await jsonOf(importHistorySchema, client.get(`${groupPath}/import`));
  expect(history.runs.map((run) => run.detail.origin)).toEqual(['second.csv', 'first.csv']);
  expect(history.lastCheck).toMatchObject({
    detail: { state: 'TO' },
    kind: ActivityKind.LIST_CHECKED,
  });
  expect(history.states).toEqual(['TO']);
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
          city: sampleCity,
          neighborhood: sampleNeighborhood,
          pricePerSquareMeterInCents: 1,
          state: 'TO',
        },
        { city: sampleCity, pricePerSquareMeterInCents: 1, state: 'TO' },
      ],
      monthsToSale: ASSUMED_MONTHS_TO_SALE,
      targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
    }),
  );
  expect(saved.details.group.assumptions.cityPrices.map((price) => price.neighborhood)).toEqual([
    sampleNeighborhood,
    '',
  ]);
  expect(saved.details.group.assumptions).toMatchObject({
    appraisalShareInBasisPoints: APPRAISAL_SHARE_IN_BASIS_POINTS,
    brokerageInBasisPoints: null,
    monthsToSale: ASSUMED_MONTHS_TO_SALE,
    targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
  });
  const negative = await client.post(`${groupPath}/assumptions`, { monthsToSale: -1 });
  await expect(negative.json()).resolves.toEqual({ problems: ['amount'] });
  await expect(jsonOf(settleViewSchema, client.post(`${groupPath}/settle`, {}))).resolves.toEqual({
    moved: 0,
  });
});

test('changes the members, the saved search, and a decision rule', async () => {
  const ports = testPorts();
  const client = apiClient(ports);
  const groupPath = await newGroupPath(client);
  const before = await jsonOf(settingsViewSchema, client.get(`${groupPath}/settings`));
  expect(before.details.members.map((person) => person.email)).toEqual([OWNER_EMAIL]);
  expect(before.metrics).toBeDefined();
  const invited = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/invitations`, { email: 'second@example.test' }),
  );
  expect(invited.invitations.map((invitation) => invitation.email)).toEqual([
    'second@example.test',
  ]);
  await joinGroup(ports, groupPath, 'second@example.test');
  const joined = await jsonOf(settingsViewSchema, client.get(`${groupPath}/settings`));
  expect(joined.details.members.map((person) => person.email)).toContain('second@example.test');
  expect(joined.invitations).toEqual([]);
  const searched = await jsonOf(
    settingsViewSchema,
    client.post(`${groupPath}/search`, {
      cities: [sampleCity, ' '],
      kinds: [PropertyKind.APARTMENT],
      maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
      minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
      saleTypes: [SaleType.DIRECT_SALE],
      states: ['to', ''],
    }),
  );
  expect(searched.details.group.savedSearch).toEqual({
    cities: [sampleCity],
    kinds: [PropertyKind.APARTMENT],
    maximumPriceInCents: MAXIMUM_PRICE_IN_CENTS,
    minimumDiscountInBasisPoints: MINIMUM_DISCOUNT_IN_BASIS_POINTS,
    saleTypes: [SaleType.DIRECT_SALE],
    states: ['TO'],
  });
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
  await expect(badRule.json()).resolves.toEqual({ problems: ['rule'] });
  const badKind = await client.post(`${groupPath}/search`, { kinds: ['castle'] });
  await expect(badKind.json()).resolves.toEqual({ problems: ['request-body'] });
  const badPrice = await client.post(`${groupPath}/search`, { maximumPriceInCents: 1.5 });
  await expect(badPrice.json()).resolves.toEqual({ problems: ['request-body'] });
  const badCities = await client.post(`${groupPath}/search`, { cities: sampleCity });
  await expect(badCities.json()).resolves.toEqual({ problems: ['request-body'] });
  const badCity = await client.post(`${groupPath}/search`, { cities: [1] });
  await expect(badCity.json()).resolves.toEqual({ problems: ['request-body'] });
});

type OwnedGroup = {
  client: ReturnType<typeof apiClient>;
  groupId: string;
  groupPath: string;
  owner: Person;
  ports: Ports;
};
