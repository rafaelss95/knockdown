const APPLICATION_BASE = "";

export function applicationBase(): string {
  return APPLICATION_BASE;
}

export function homePath(): string {
  return `${APPLICATION_BASE}/`;
}

export function onboardingPath(): string {
  return `${APPLICATION_BASE}/onboarding`;
}

export function lotsPath(): string {
  return `${APPLICATION_BASE}/lotes`;
}

export function lotPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/lotes/${opportunityId}`;
}

export function dossierPath(opportunityId: string): string {
  return `${APPLICATION_BASE}/lotes/${opportunityId}/dossie`;
}

export function bidsPath(): string {
  return `${APPLICATION_BASE}/meus-lances`;
}

export function importsPath(): string {
  return `${APPLICATION_BASE}/importacoes`;
}

export function groupsPath(): string {
  return `${APPLICATION_BASE}/meus-grupos`;
}

export function groupPath(): string {
  return `${APPLICATION_BASE}/grupo`;
}

export function boardPath(): string {
  return `${APPLICATION_BASE}/triagem`;
}
