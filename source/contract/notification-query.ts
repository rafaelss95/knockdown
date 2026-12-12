const BEFORE_PARAMETER = 'before';

export function notificationQuery(beforeNumber: number): URLSearchParams {
  return new URLSearchParams([[BEFORE_PARAMETER, String(beforeNumber)]]);
}

export function beforeNumberFrom(query: URLSearchParams): number | null {
  const beforeNumber = Number(query.get(BEFORE_PARAMETER));
  return Number.isSafeInteger(beforeNumber) && beforeNumber > 0 ? beforeNumber : null;
}
