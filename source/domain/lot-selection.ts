export const MAXIMUM_SELECTED_COUNT = 50;

export enum SelectionProblem {
  ARCHIVED = 'archived',
  SELECTION = 'selection',
}

export function isValidSelection(opportunityIds: readonly string[]): boolean {
  const isSized = opportunityIds.length > 0 && opportunityIds.length <= MAXIMUM_SELECTED_COUNT;
  const isFilled = opportunityIds.every((opportunityId) => opportunityId.length > 0);
  return isSized && isFilled && new Set(opportunityIds).size === opportunityIds.length;
}
