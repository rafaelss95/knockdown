const APPLICATION_BASE = "/app";

export function applicationBase(): string {
  return APPLICATION_BASE;
}

export function homePath(): string {
  return `${APPLICATION_BASE}/`;
}

export function groupsPath(): string {
  return `${APPLICATION_BASE}/groups`;
}

export function groupLotsPath(groupId: string): string {
  return `/groups/${groupId}`;
}

export function boardPath(groupId: string): string {
  return `/groups/${groupId}/board`;
}

export function bidsPath(groupId: string): string {
  return `/groups/${groupId}/bids`;
}

export function importPath(groupId: string): string {
  return `/groups/${groupId}/import`;
}

export function membersPath(groupId: string): string {
  return `/groups/${groupId}/settings`;
}
