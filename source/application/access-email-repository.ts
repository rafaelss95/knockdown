import type { AuditStamp } from '#source/application/audit-stamp';

export type AccessEmail = { addedAt: string; addedByName: string; email: string };

export type AccessEmailRepository = {
  add: (email: string, stamp: AuditStamp) => Promise<void>;
  all: () => Promise<ReadonlyArray<AccessEmail>>;
  isListed: (email: string) => Promise<boolean>;
  remove: (email: string, stamp: AuditStamp) => Promise<void>;
};
