import type { InferOutput } from 'valibot';
import { array, boolean, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { Activity, GroupMember, Opportunity, Person, Ports } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { auditStamp } from '#source/application/audit';
import { isUndoableMove } from '#source/application/funnel-moves';
import { activitySchema } from '#source/application/ports';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { GroupRole } from '#source/domain/group';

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
  const movedIds = new Set<string>();
  const entries: NotificationEntry[] = [];
  for (const activity of activities) {
    if (isAdminOnly(activity) && !roster.adminGroupIds.has(activity.groupId)) {
      continue;
    }
    const opportunity = opportunities.get(activity.opportunityId ?? '') ?? null;
    const state = states.get(activity.activityNumber);
    entries.push({
      activity,
      activityNumber: activity.activityNumber,
      actorName: activity.createdBy == null ? null : (roster.names.get(activity.createdBy) ?? null),
      canUndo: isUndoableMove(activity, opportunity, movedIds),
      groupName: groupNames.get(activity.groupId) ?? '',
      isUnread: state == null ? readAt == null || activity.createdAt > readAt : !state,
      lotAddress: opportunity?.lot.address ?? null,
    });
  }
  return {
    entries,
    hasMore: fetched.length > NOTIFICATION_LIMIT,
    unreadCount: entries.filter((entry) => entry.isUnread).length,
  };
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

function isAdminOnly(activity: Activity): boolean {
  switch (activity.kind) {
    case ActivityKind.BID_EDITED:
    case ActivityKind.BID_RECORDED:
    case ActivityKind.BID_UNDONE:
    case ActivityKind.CARD_MOVED:
    case ActivityKind.CHECKLIST_ANSWERED:
    case ActivityKind.COMPARABLE_ADDED:
    case ActivityKind.COMPARABLE_REMOVED:
    case ActivityKind.COST_LINE_REMOVED:
    case ActivityKind.COST_LINE_SAVED:
    case ActivityKind.DAILY_RUN:
    case ActivityKind.DEAL_CHANGED:
    case ActivityKind.DEBT_RECORDED:
    case ActivityKind.DEBT_REMOVED:
    case ActivityKind.DOCUMENTS_CHANGED:
    case ActivityKind.LIST_CHECKED:
    case ActivityKind.LIST_IMPORTED:
    case ActivityKind.LOT_ARCHIVED:
    case ActivityKind.LOT_CHANGED:
    case ActivityKind.LOT_CREATED:
    case ActivityKind.LOT_RESTORED:
    case ActivityKind.RECORD_READ:
    case ActivityKind.REVIEW_RECORDED:
    case ActivityKind.SALE_TERMS_CHANGED:
    case ActivityKind.SALE_TERMS_CHECKED:
    case ActivityKind.SCENARIO_CHANGED:
    case ActivityKind.VOTE_CAST:
      return false;
    case ActivityKind.SETTINGS_CHANGED: {
      const part = activity.detail.part;
      return adminOnlyParts.some((adminPart) => adminPart === part);
    }
  }
}

async function rosterOf(
  ports: Ports,
  membersByGroup: ReadonlyMap<string, readonly GroupMember[]>,
  activities: readonly Activity[],
  personId: string,
): Promise<Roster> {
  const names = new Map<string, string>();
  const adminGroupIds = new Set<string>();
  for (const [groupId, members] of membersByGroup) {
    for (const member of members) {
      names.set(member.id, member.displayName);
      if (member.id === personId && member.role === GroupRole.ADMIN) {
        adminGroupIds.add(groupId);
      }
    }
  }
  const missingIds = new Set<string>();
  for (const activity of activities) {
    if (activity.createdBy == null || names.has(activity.createdBy)) {
      continue;
    }
    missingIds.add(activity.createdBy);
  }
  if (missingIds.size > 0) {
    for (const person of await ports.people.named([...missingIds])) {
      names.set(person.id, person.displayName);
    }
  }
  return { adminGroupIds, names };
}

async function opportunitiesOf(
  ports: Ports,
  activities: readonly Activity[],
): Promise<ReadonlyMap<string, Opportunity>> {
  const opportunityIds = new Set<string>();
  for (const activity of activities) {
    if (activity.opportunityId != null) {
      opportunityIds.add(activity.opportunityId);
    }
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
  entries: pipe(array(notificationEntrySchema), readonly()),
  hasMore: boolean(),
  unreadCount: number(),
});

type Roster = { adminGroupIds: ReadonlySet<string>; names: ReadonlyMap<string, string> };

export type NotificationEntry = InferOutput<typeof notificationEntrySchema>;

export type NotificationList = InferOutput<typeof notificationListSchema>;
