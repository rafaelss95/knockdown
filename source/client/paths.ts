export function accessPath(): string {
  return '/access';
}

export function accountDeletionPath(): string {
  return '/account/delete';
}

export function homePath(): string {
  return '/';
}

export function onboardingPath(): string {
  return '/onboarding';
}

export function signOutPath(): string {
  return '/cdn-cgi/access/logout';
}

export function groupsPath(): string {
  return '/groups';
}

export function groupLotsPath(
  groupId: string,
  query: URLSearchParams = new URLSearchParams(),
): string {
  const search = String(query);
  const path = `/groups/${groupId}`;
  return search.length === 0 ? path : `${path}?${search}`;
}

export function lotPath(opportunityId: string): string {
  return `/opportunities/${opportunityId}`;
}

export function funnelPath(groupId: string): string {
  return `/groups/${groupId}/funnel`;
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

export function dossierPath(opportunityId: string): string {
  return `/opportunities/${opportunityId}/dossier`;
}

export function aboutPagePath(): string {
  return '/site/about';
}

export function privacyPagePath(): string {
  return '/site/privacy';
}

export function termsPath(): string {
  return '/terms';
}

export function vocabularyPath(): string {
  return '/vocabulary';
}
