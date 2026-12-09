import type {
  Activity,
  ImportChanges,
  ListingChange,
  LotVersion,
  Opportunity,
  Person,
  Ports,
  VersionRecord,
} from "#source/application/ports.ts";
import type { FieldVersion } from "#source/domain/lot-evidence.ts";
import type { Lot, LotField } from "#source/domain/lot.ts";
import { requireGroup } from "#source/application/access.ts";
import { automaticActivity } from "#source/application/board-automation.ts";
import { newOpportunity } from "#source/application/opportunities.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { confirmedFields } from "#source/domain/lot-evidence.ts";
import { lotChanges, LotSource, matchesSearch, mergeReportedLot } from "#source/domain/lot.ts";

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
  const work = startImport(ports, actor, origin, {
    fieldRecords: await ports.lotFields.forGroup(groupId),
    opportunities,
    versions: await ports.opportunities.versionsForGroup(groupId),
  });
  const listed = new Set<string>();
  for (const lot of lots) {
    listed.add(lot.sourceIdentifier);
    const known = work.known.get(sourceKey(lot));
    if (known != null) {
      updateLot(work, known, lot);
      continue;
    }
    if (!matchesSearch(lot, group.savedSearch)) {
      work.summary.skipped += 1;
      continue;
    }
    addLot(work, groupId, lot);
  }
  delistLots(work, opportunities, lots, listed);
  work.activities.push({
    createdAt: ports.clock(),
    createdBy: actor.id,
    detail: {
      ...work.summary,
      origin,
      rejected: rejectedRowCount,
      states: [...new Set(lots.map((lot) => lot.state))]
        .toSorted((one, other) => one.localeCompare(other))
        .join(" "),
    },
    groupId,
    isAutomatic: true,
    kind: ActivityKind.LIST_IMPORTED,
    opportunityId: null,
  });
  await ports.imports.save(changesOf(work));
  return work.summary;
}

function startImport(
  ports: Ports,
  actor: Person,
  origin: string,
  records: GroupLotRecords,
): ImportWork {
  const known = new Map<string, KnownLot>();
  for (const opportunity of records.opportunities) {
    known.set(sourceKey(opportunity.lot), {
      confirmed: confirmedFields(records.fieldRecords.get(opportunity.id) ?? []),
      latestLot: records.versions.get(opportunity.id)?.at(-1)?.lot ?? opportunity.lot,
      opportunity,
    });
  }
  return {
    activities: [],
    actor,
    createdOpportunities: [],
    known,
    listingChanges: new Map(),
    origin,
    ports,
    summary: { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
    versions: [],
  };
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
  work.summary.created += 1;
}

function updateLot(work: ImportWork, known: KnownLot, lot: Lot): void {
  const { opportunity } = known;
  const changes = lotChanges(known.latestLot, lot);
  if (changes.length === 0) {
    if (!opportunity.isInLatestList) {
      relist(work, known, opportunity.lot, known.latestLot, work.ports.clock());
    }
    work.summary.unchanged += 1;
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
      fields: changes.join(" "),
      origin: work.origin,
    }),
  );
  work.summary.changed += 1;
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
  lots: readonly Lot[],
  listed: ReadonlySet<string>,
): void {
  const states = new Set(lots.map((lot) => lot.state));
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
    });
    work.summary.delisted += 1;
  }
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

type GroupLotRecords = {
  fieldRecords: ReadonlyMap<string, readonly FieldVersion[]>;
  opportunities: readonly Opportunity[];
  versions: ReadonlyMap<string, readonly LotVersion[]>;
};

export type ImportSummary = {
  changed: number;
  created: number;
  delisted: number;
  skipped: number;
  unchanged: number;
};

type ImportWork = {
  activities: Activity[];
  actor: Person;
  createdOpportunities: Opportunity[];
  known: Map<string, KnownLot>;
  listingChanges: Map<string, ListingChange>;
  origin: string;
  ports: Ports;
  summary: ImportSummary;
  versions: VersionRecord[];
};

type KnownLot = {
  confirmed: readonly LotField[];
  latestLot: Lot;
  opportunity: Opportunity;
};
