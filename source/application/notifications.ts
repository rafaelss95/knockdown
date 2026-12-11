import type { Activity, Person, Ports } from '#source/application/ports';
import { ActivityKind } from '#source/application/ports';

const NOTIFICATION_LIMIT = 30;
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

export async function notifications(ports: Ports, actor: Person): Promise<NotificationList> {
  const groups = await ports.groups.forPerson(actor.id);
  const readAt = await ports.people.notificationsReadAt(actor.id);
  const activities = await ports.activities.byOthers(
    groups.map((group) => group.id),
    notificationKinds,
    actor.id,
    NOTIFICATION_LIMIT,
  );
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));
  const names = await memberNames(
    ports,
    groups.map((group) => group.id),
  );
  const addresses = await lotAddresses(ports, activities);
  const entries = activities.map((activity) => ({
    activity,
    actorName: activity.createdBy == null ? null : (names.get(activity.createdBy) ?? null),
    groupName: groupNames.get(activity.groupId) ?? '',
    isUnread: readAt == null || activity.createdAt > readAt,
    lotAddress: addresses.get(activity.opportunityId ?? '') ?? null,
  }));
  return { entries, unreadCount: entries.filter((entry) => entry.isUnread).length };
}

export async function readNotifications(ports: Ports, actor: Person): Promise<NotificationList> {
  await ports.people.markNotificationsRead(actor.id, ports.clock());
  return notifications(ports, actor);
}

async function memberNames(
  ports: Ports,
  groupIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const names = new Map<string, string>();
  for (const groupId of groupIds) {
    for (const member of await ports.groups.members(groupId)) {
      names.set(member.id, member.displayName);
    }
  }
  return names;
}

async function lotAddresses(
  ports: Ports,
  activities: readonly Activity[],
): Promise<ReadonlyMap<string, string>> {
  const addresses = new Map<string, string>();
  for (const activity of activities) {
    const opportunityId = activity.opportunityId;
    if (opportunityId == null || addresses.has(opportunityId)) {
      continue;
    }
    const opportunity = await ports.opportunities.find(opportunityId);
    if (opportunity != null) {
      addresses.set(opportunityId, opportunity.lot.address);
    }
  }
  return addresses;
}

export type NotificationEntry = {
  activity: Activity;
  actorName: string | null;
  groupName: string;
  isUnread: boolean;
  lotAddress: string | null;
};

export type NotificationList = {
  entries: readonly NotificationEntry[];
  unreadCount: number;
};
