import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { boolean, nullable, number, object, string } from 'valibot';
import type { GroupMember, Ports, LoggedActivity } from '#source/application/ports';
import type { Activity, Opportunity, Person } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { auditStamp } from '#source/application/audit';
import { isUndoableMove } from '#source/application/funnel-moves';
import { namesAmong } from '#source/application/names';
import { activitySchema } from '#source/application/stored-records';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { GroupRole } from '#source/domain/group';
import { listSchema } from '#source/domain/list-schema';

const NOTIFICATION_LIMIT = 30;
const adminOnlyParts = [SettingsPart.INVITATION, SettingsPart.ROLE] as const;
const notificationKinds = [
  ActivityKind.BID_RECORDED,
  ActivityKind.BID_UNDONE,
  ActivityKind.CARD_MOVED,
  ActivityKind.DOCUMENTS_CHANGED,
  ActivityKind.LIST_IMPORTED,
  ActivityKind.LOT_ARCHIVED,
  ActivityKind.LOT_CHANGED,
  ActivityKind.LOT_CREATED,
  ActivityKind.LOT_RESTORED,
  ActivityKind.SALE_TERMS_CHANGED,
  ActivityKind.SALE_TERMS_CHECKED,
  ActivityKind.SETTINGS_CHANGED,
  ActivityKind.VOTE_CAST,
] as const;

export async function notifications(
  ports: Ports,
  actor: Person,
  beforeNumber: number | null = null,
): Promise<NotificationList> {
  const [groups, membersByGroup, readAt, states] = await Promise.all([
    ports.groups.forPerson(actor.id),
    ports.groups.fellowMembers(actor.id),
    ports.people.notificationsReadAt(actor.id),
    ports.people.notificationStates(actor.id),
  ]);
  const fetched = await ports.activities.byOthers(
    groups.map((group) => group.id),
    notificationKinds,
    actor.id,
    { beforeNumber, limit: NOTIFICATION_LIMIT + 1 },
  );
  const activities = fetched.slice(0, NOTIFICATION_LIMIT);
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));
  const [opportunities, roster] = await Promise.all([
    opportunitiesOf(ports, activities),
    rosterOf(ports, membersByGroup, activities, actor.id),
  ]);
  const entries = notificationEntries(activities, {
    groupNames,
    isUnread: (activity) => isUnread(activity, readAt, states),
    opportunities,
    roster,
  });
  return {
    entries,
    hasMore: fetched.length > NOTIFICATION_LIMIT,
    unreadCount: entries.filter((entry) => entry.isUnread).length,
  };
}

function notificationEntries(
  activities: ReadonlyArray<LoggedActivity>,
  { groupNames, isUnread: isStillUnread, opportunities, roster }: EntryFacts,
): ReadonlyArray<NotificationEntry> {
  const movedIds = new Set<string>();
  const entries: NotificationEntry[] = [];
  for (const activity of activities) {
    if (isHidden(activity, roster)) {
      continue;
    }
    const opportunity = opportunities.get(activity.opportunityId ?? '') ?? null;
    entries.push({
      activity,
      activityNumber: activity.activityNumber,
      actorName: roster.names.get(activity.createdBy ?? '') ?? null,
      canUndo: isUndoableMove(activity, opportunity, movedIds),
      groupName: groupNames.get(activity.groupId) ?? '',
      isUnread: isStillUnread(activity),
      lotAddress: opportunity?.lot.address ?? null,
    });
  }
  return entries;
}

export async function readNotifications(ports: Ports, actor: Person): Promise<NotificationList> {
  await ports.people.markNotificationsRead(actor.id, auditStamp(ports, actor));
  return notifications(ports, actor);
}

export async function markNotification(
  ports: Ports,
  actor: Person,
  activityNumber: number,
  isRead: boolean,
): Promise<NotificationList> {
  const list = await notifications(ports, actor, activityNumber + 1);
  if (!list.entries.some((entry) => entry.activityNumber === activityNumber)) {
    throw new AbsentResourceError();
  }
  await ports.people.markNotification(actor.id, activityNumber, isRead, auditStamp(ports, actor));
  return notifications(ports, actor);
}

function isHidden(activity: Activity, { adminGroupIds }: Roster): boolean {
  return isAdminOnly(activity) && !adminGroupIds.has(activity.groupId);
}

function isAdminOnly(activity: Activity): boolean {
  const { part } = activity.detail;
  return (
    activity.kind === ActivityKind.SETTINGS_CHANGED &&
    adminOnlyParts.some((adminPart) => adminPart === part)
  );
}

function isUnread(
  activity: LoggedActivity,
  readAt: string | null,
  states: ReadonlyMap<number, boolean>,
): boolean {
  const isRead = states.get(activity.activityNumber);
  if (isRead != null) {
    return !isRead;
  }
  return readAt == null || instantFrom(activity.createdAt) > instantFrom(readAt);
}

async function rosterOf(
  ports: Ports,
  membersByGroup: ReadonlyMap<string, ReadonlyArray<GroupMember>>,
  activities: ReadonlyArray<Activity>,
  personId: string,
): Promise<Roster> {
  const adminGroupIds = new Set<string>();
  for (const [groupId, members] of membersByGroup) {
    if (!members.some((member) => member.id === personId && member.role === GroupRole.ADMIN)) {
      continue;
    }
    adminGroupIds.add(groupId);
  }
  const names = await namesAmong(
    ports,
    [...membersByGroup.values()].flat(),
    activities.flatMap((activity) => (activity.createdBy == null ? [] : [activity.createdBy])),
  );
  return { adminGroupIds, names };
}

async function opportunitiesOf(
  ports: Ports,
  activities: ReadonlyArray<Activity>,
): Promise<ReadonlyMap<string, Opportunity>> {
  const opportunityIds = new Set<string>();
  for (const activity of activities) {
    if (activity.opportunityId == null) {
      continue;
    }
    opportunityIds.add(activity.opportunityId);
  }
  const opportunities = await ports.opportunities.identified([...opportunityIds]);
  return new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
}

const notificationEntrySchema = object({
  activity: activitySchema,
  activityNumber: number(),
  actorName: nullable(string()),
  canUndo: boolean(),
  groupName: string(),
  isUnread: boolean(),
  lotAddress: nullable(string()),
});
export const notificationListSchema = object({
  entries: listSchema(notificationEntrySchema),
  hasMore: boolean(),
  unreadCount: number(),
});

type EntryFacts = {
  groupNames: ReadonlyMap<string, string>;
  isUnread: (activity: LoggedActivity) => boolean;
  opportunities: ReadonlyMap<string, Opportunity>;
  roster: Roster;
};

export type NotificationEntry = InferOutput<typeof notificationEntrySchema>;

export type NotificationList = InferOutput<typeof notificationListSchema>;

type Roster = { adminGroupIds: ReadonlySet<string>; names: ReadonlyMap<string, string> };
