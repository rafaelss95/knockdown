export enum LotStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

export const lotStatuses = [LotStatus.ACTIVE, LotStatus.ARCHIVED] as const;
