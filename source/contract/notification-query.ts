import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const BEFORE_PARAMETER = 'before';

export function notificationQuery(beforeNumber: number): URLSearchParams {
  return new URLSearchParams([[BEFORE_PARAMETER, String(beforeNumber)]]);
}

export function beforeNumberFrom(query: URLSearchParams): number | null {
  const beforeNumber = numberOrNull(query.get(BEFORE_PARAMETER)) ?? 0;
  return Number.isSafeInteger(beforeNumber) && beforeNumber > 0 ? beforeNumber : null;
}
