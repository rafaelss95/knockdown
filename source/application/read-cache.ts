import type { Ports } from '#source/application/ports';

const readMethods = {
  activities: ['byOthers', 'feed', 'forOpportunity', 'latest', 'latestForGroup', 'recent'],
  bids: ['forGroup', 'forOpportunity'],
  checklists: ['answers', 'answersForGroup'],
  comparables: ['forOpportunity'],
  deals: ['members', 'membersForGroup'],
  debts: ['forGroup', 'forOpportunity'],
  groups: ['all', 'everyone', 'fellowMembers', 'find', 'forPerson', 'members', 'rules'],
  importFiles: ['find', 'idsFor'],
  imports: [],
  invitations: ['find', 'pendingForEmail', 'pendingForGroup'],
  listSearches: ['forPerson'],
  lotFields: ['forGroup', 'forOpportunities', 'forOpportunity'],
  opportunities: [
    'find',
    'findBySource',
    'forGroup',
    'forSourceIdentifiers',
    'identified',
    'latestVersions',
    'pricedLots',
    'versions',
    'versionsOfRecordedLots',
  ],
  people: ['find', 'findByEmail', 'named', 'notificationStates', 'notificationsReadAt'],
  reviews: ['forGroup', 'forOpportunity'],
  saleTerms: ['checked', 'checkedForGroup', 'find', 'history'],
  scenarios: ['find', 'forGroup'],
  votes: ['history', 'historyForGroup', 'latest', 'latestForGroup'],
} as const satisfies ReadMethods;

export function readCachedPorts(ports: Ports): Ports {
  const cache = new Map<string, Promise<unknown>>();
  const cached = <Name extends RepositoryName>(name: Name): Ports[Name] =>
    cachedRepository(name, ports[name], readMethods[name], cache);
  return {
    ...ports,
    activities: cached('activities'),
    bids: cached('bids'),
    checklists: cached('checklists'),
    comparables: cached('comparables'),
    deals: cached('deals'),
    debts: cached('debts'),
    groups: cached('groups'),
    importFiles: cached('importFiles'),
    imports: cached('imports'),
    invitations: cached('invitations'),
    listSearches: cached('listSearches'),
    lotFields: cached('lotFields'),
    opportunities: cached('opportunities'),
    people: cached('people'),
    reviews: cached('reviews'),
    saleTerms: cached('saleTerms'),
    scenarios: cached('scenarios'),
    votes: cached('votes'),
  };
}

function cachedRepository<T extends object>(
  name: string,
  repository: T,
  reads: readonly PropertyKey[],
  cache: Map<string, Promise<unknown>>,
): T {
  return new Proxy(repository, {
    get: (target, property, receiver) => {
      const value: unknown = Reflect.get(target, property, receiver);
      if (typeof value !== 'function') {
        return value;
      }
      if (!reads.includes(property)) {
        return async (...parameters: unknown[]): Promise<unknown> => {
          cache.clear();
          try {
            return await Reflect.apply(value, target, parameters);
          } finally {
            cache.clear();
          }
        };
      }
      return async (...parameters: unknown[]): Promise<unknown> => {
        const key = `${name}.${String(property)}:${JSON.stringify(parameters)}`;
        const known = cache.get(key);
        if (known != null) {
          return known;
        }
        const read: Promise<unknown> = Promise.resolve(Reflect.apply(value, target, parameters));
        cache.set(key, read);
        read.catch(() => cache.delete(key));
        return read;
      };
    },
  });
}

type ReadMethods = { [Name in keyof Ports]?: readonly (keyof Ports[Name])[] };

type RepositoryName = keyof typeof readMethods;
