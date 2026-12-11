export enum LotStanding {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

export const lotStandings = [LotStanding.ACTIVE, LotStanding.ARCHIVED] as const;
