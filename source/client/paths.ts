const APPLICATION_BASE = '';

export function accountDeletionPath(): string {
  return `${APPLICATION_BASE}/account/delete`;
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

export function lotPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}`;
}

export function funnelPath(groupId: string): string {
  return `${APPLICATION_BASE}/groups/${groupId}/funnel`;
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

export function editLotPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}/edit`;
}

export function dossierPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/opportunities/${opportunityId}/dossier`;
}

export function termsPath(): string {
  return `${APPLICATION_BASE}/terms`;
}

export function vocabularyPath(): string {
  return `${APPLICATION_BASE}/vocabulary`;
}
