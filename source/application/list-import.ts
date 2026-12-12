import type { InferOutput } from 'valibot';
import { number, object } from 'valibot';
import type {
  Activity,
  ImportChanges,
  ListingChange,
  LotVersion,
  Opportunity,
  Person,
  Ports,
  PurchaseGroup,
  VersionRecord,
} from '#source/application/ports';
import type { Lot, LotField } from '#source/domain/lot';
import { requireGroup } from '#source/application/access';
import { automaticActivity } from '#source/application/funnel-automation';
import { keptImportFileIds } from '#source/application/import-files';
import { newOpportunity } from '#source/application/opportunities';
import { ActivityKind } from '#source/domain/activity';
import { lotChanges, LotSource, matchesSearch, mergeReportedLot } from '#source/domain/lot';
import { confirmedFields } from '#source/domain/lot-evidence';

enum LotOutcome {
  CHANGED = 'changed',
  CREATED = 'created',
  DELISTED = 'delisted',
  SKIPPED = 'skipped',
  UNCHANGED = 'unchanged',
}

export async function importLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  lots: readonly Lot[],
  origin: string,
  rejectedRowCount = 0,
): Promise<ImportSummary> {
  const group = await requireGroup(ports, actor.id, groupId);
  const opportunities = await ports.opportunities.forGroup(groupId);
  const work = await startImport(ports, actor, origin, opportunities);
  readLots(work, group, lots);
  const states = lots.map((lot) => lot.state);
  const listed = new Set(lots.map((lot) => lot.sourceIdentifier));
  delistLots(work, opportunities, new Set(states), listed);
  work.activities.push(listActivity(work, groupId, { fileId: '', rejectedRowCount, states }));
  await ports.imports.save(changesOf(work));
  return summaryOf(work);
}

export async function importListPart(
  ports: Ports,
  actor: Person,
  groupId: string,
  lots: readonly Lot[],
  origin: string,
): Promise<ImportSummary> {
  const group = await requireGroup(ports, actor.id, groupId);
  const opportunities = await ports.opportunities.forSourceIdentifiers(
    groupId,
    lots.map((lot) => lot.sourceIdentifier),
  );
  const work = await startImport(ports, actor, origin, opportunities);
  readLots(work, group, lots);
  await ports.imports.save(changesOf(work));
  return summaryOf(work);
}

export async function finishListImport(
  ports: Ports,
  actor: Person,
  groupId: string,
  report: ListReport,
): Promise<ImportSummary> {
  await requireGroup(ports, actor.id, groupId);
  const opportunities = await ports.opportunities.forGroup(groupId);
  const work = emptyWork(ports, actor, report.origin, { ...report.summary, delisted: 0 });
  delistLots(work, opportunities, new Set(report.states), new Set(report.listedIdentifiers));
  const keptIds = report.fileId.length === 0 ? [] : await keptImportFileIds(ports, groupId);
  const fileId = keptIds.includes(report.fileId) ? report.fileId : '';
  work.activities.push(
    listActivity(work, groupId, {
      fileId,
      rejectedRowCount: report.rejectedRowCount,
      states: report.states,
    }),
  );
  await ports.imports.save(changesOf(work));
  return summaryOf(work);
}

async function startImport(
  ports: Ports,
  actor: Person,
  origin: string,
  opportunities: readonly Opportunity[],
): Promise<ImportWork> {
  const opportunityIds = opportunities.map((opportunity) => opportunity.id);
  const fieldRecords = await ports.lotFields.forOpportunities(opportunityIds);
  const latestVersions = await ports.opportunities.latestVersions(opportunityIds);
  const work = emptyWork(ports, actor, origin, {
    changed: 0,
    created: 0,
    delisted: 0,
    skipped: 0,
    unchanged: 0,
  });
  for (const opportunity of opportunities) {
    work.known.set(sourceKey(opportunity.lot), {
      confirmed: confirmedFields(fieldRecords.get(opportunity.id) ?? []),
      latestLot: latestVersions.get(opportunity.id)?.lot ?? opportunity.lot,
      opportunity,
    });
  }
  return work;
}

function emptyWork(
  ports: Ports,
  actor: Person,
  origin: string,
  startingSummary: ImportSummary,
): ImportWork {
  return {
    activities: [],
    actor,
    createdOpportunities: [],
    known: new Map(),
    listingChanges: new Map(),
    origin,
    outcomes: [],
    ports,
    startingSummary,
    versions: [],
  };
}

function readLots(work: ImportWork, group: PurchaseGroup, lots: readonly Lot[]): void {
  for (const lot of lots) {
    const known = work.known.get(sourceKey(lot));
    if (known != null) {
      updateLot(work, known, lot);
      continue;
    }
    if (!matchesSearch(lot, group.savedSearch)) {
      work.outcomes.push(LotOutcome.SKIPPED);
      continue;
    }
    addLot(work, group.id, lot);
  }
}

function addLot(work: ImportWork, groupId: string, lot: Lot): void {
  const created = newOpportunity(work.ports, work.actor, groupId, lot);
  work.createdOpportunities.push(created);
  work.versions.push({
    opportunityId: created.id,
    version: versionOf(work, lot, [], created.createdAt),
  });
  work.activities.push(
    automaticActivity(created, ActivityKind.LOT_CREATED, created.createdAt, {
      origin: work.origin,
    }),
  );
  work.known.set(sourceKey(lot), { confirmed: [], latestLot: lot, opportunity: created });
  work.outcomes.push(LotOutcome.CREATED);
}

function updateLot(work: ImportWork, known: KnownLot, lot: Lot): void {
  const { opportunity } = known;
  const changes = lotChanges(known.latestLot, lot);
  if (changes.length === 0) {
    if (!opportunity.isInLatestList) {
      relist(work, known, opportunity.lot, known.latestLot, work.ports.clock());
    }
    work.outcomes.push(LotOutcome.UNCHANGED);
    return;
  }
  const now = work.ports.clock();
  const reportedFields = changes.filter((field) => !known.confirmed.includes(field));
  relist(work, known, mergeReportedLot(opportunity.lot, lot, reportedFields), lot, now);
  work.versions.push({
    opportunityId: opportunity.id,
    version: versionOf(work, lot, changes, now),
  });
  work.activities.push(
    automaticActivity(opportunity, ActivityKind.LOT_CHANGED, now, {
      fields: changes.join(' '),
      origin: work.origin,
    }),
  );
  work.outcomes.push(LotOutcome.CHANGED);
}

function relist(
  work: ImportWork,
  known: KnownLot,
  lot: Lot,
  latestLot: Lot,
  updatedAt: string,
): void {
  const opportunity = { ...known.opportunity, isInLatestList: true, lot, updatedAt };
  work.listingChanges.set(opportunity.id, {
    id: opportunity.id,
    isInLatestList: true,
    lot,
    updatedAt,
    updatedBy: work.actor.id,
  });
  work.known.set(sourceKey(opportunity.lot), {
    confirmed: known.confirmed,
    latestLot,
    opportunity,
  });
}

function delistLots(
  work: ImportWork,
  opportunities: readonly Opportunity[],
  states: ReadonlySet<string>,
  listed: ReadonlySet<string>,
): void {
  for (const opportunity of opportunities) {
    const isTracked =
      opportunity.lot.source === LotSource.CAIXA && states.has(opportunity.lot.state);
    if (!isTracked || listed.has(opportunity.lot.sourceIdentifier) || !opportunity.isInLatestList) {
      continue;
    }
    work.listingChanges.set(opportunity.id, {
      id: opportunity.id,
      isInLatestList: false,
      lot: opportunity.lot,
      updatedAt: work.ports.clock(),
      updatedBy: work.actor.id,
    });
    work.outcomes.push(LotOutcome.DELISTED);
  }
}

function listActivity(work: ImportWork, groupId: string, run: ListRun): Activity {
  return {
    createdAt: work.ports.clock(),
    createdBy: work.actor.id,
    detail: {
      ...summaryOf(work),
      ...(run.fileId.length === 0 ? {} : { fileId: run.fileId }),
      origin: work.origin,
      rejected: run.rejectedRowCount,
      states: [...new Set(run.states)].toSorted((one, other) => one.localeCompare(other)).join(' '),
    },
    groupId,
    isAutomatic: true,
    kind: ActivityKind.LIST_IMPORTED,
    opportunityId: null,
  };
}

function versionOf(
  work: ImportWork,
  lot: Lot,
  changedFields: readonly LotField[],
  createdAt: string,
): LotVersion {
  return {
    authorName: work.actor.displayName,
    changedFields,
    createdAt,
    createdBy: work.actor.id,
    lot,
    origin: work.origin,
  };
}

function summaryOf(work: ImportWork): ImportSummary {
  const countOf = (outcome: LotOutcome): number =>
    work.startingSummary[outcome] + work.outcomes.filter((one) => one === outcome).length;
  return {
    changed: countOf(LotOutcome.CHANGED),
    created: countOf(LotOutcome.CREATED),
    delisted: countOf(LotOutcome.DELISTED),
    skipped: countOf(LotOutcome.SKIPPED),
    unchanged: countOf(LotOutcome.UNCHANGED),
  };
}

function changesOf(work: ImportWork): ImportChanges {
  return {
    activities: work.activities,
    createdOpportunities: work.createdOpportunities,
    listingChanges: [...work.listingChanges.values()],
    versions: work.versions,
  };
}

function sourceKey(lot: Lot): string {
  return `${lot.source}:${lot.sourceIdentifier}`;
}

export const importSummarySchema = object({
  changed: number(),
  created: number(),
  delisted: number(),
  skipped: number(),
  unchanged: number(),
});

type ImportWork = {
  activities: Activity[];
  actor: Person;
  createdOpportunities: Opportunity[];
  known: Map<string, KnownLot>;
  listingChanges: Map<string, ListingChange>;
  origin: string;
  outcomes: LotOutcome[];
  ports: Ports;
  startingSummary: ImportSummary;
  versions: VersionRecord[];
};

type KnownLot = { confirmed: readonly LotField[]; latestLot: Lot; opportunity: Opportunity };

type ListRun = { fileId: string; rejectedRowCount: number; states: readonly string[] };

export type ListReport = {
  fileId: string;
  listedIdentifiers: readonly string[];
  origin: string;
  rejectedRowCount: number;
  states: readonly string[];
  summary: ImportSummary;
};

export type ImportSummary = InferOutput<typeof importSummarySchema>;
