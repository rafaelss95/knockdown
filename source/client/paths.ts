const APPLICATION_BASE = '';

export function applicationBase(): string {
  return APPLICATION_BASE;
}

export function homePath(): string {
  return `${APPLICATION_BASE}/`;
}

export function onboardingPath(): string {
  return `${APPLICATION_BASE}/onboarding`;
}

export function signOutPath(): string {
  return `${APPLICATION_BASE}/cdn-cgi/access/logout`;
}

export function groupsPath(): string {
  return `${APPLICATION_BASE}/groups`;
}

export function groupLotsPath(
  groupId: string,
  query: URLSearchParams = new URLSearchParams(),
): string {
  const search = query.toString();
  const path = `${APPLICATION_BASE}/groups/${groupId}`;
  return search.length === 0 ? path : `${path}?${search}`;
}

export function showcasePath(groupId: string, search = ''): string {
  const query = new URLSearchParams(search).toString();
  const path = `${APPLICATION_BASE}/groups/${groupId}/showcase`;
  return query.length === 0 ? path : `${path}?${query}`;
}

export function newLotPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/opportunities/new`;
}

export function lotPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}`;
}

export function boardPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/board`;
}

export function bidsPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/bids`;
}

export function importPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/import`;
}

export function membersPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/settings`;
}

export function dossierPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}/dossier`;
}

export function groupSimulationPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}/group-simulation`;
}
