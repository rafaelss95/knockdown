import type { Activity } from '#source/contract/shared';

export function textOf(activity: Activity, key: string): string {
  return String(activity.detail[key] ?? '');
}

export function amountOf(activity: Activity, key: string): number | null {
  const value = activity.detail[key];
  return typeof value === 'number' ? value : null;
}

export function countOf(activity: Activity, key: string): number {
  return amountOf(activity, key) ?? 0;
}
