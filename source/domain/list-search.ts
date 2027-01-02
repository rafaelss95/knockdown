export enum ListSearchProblem {
  NAME = 'search-name',
}

export function listSearchProblems(search: ListSearch): ReadonlyArray<ListSearchProblem> {
  return search.name.trim().length === 0 ? [ListSearchProblem.NAME] : [];
}

export type ListSearch = { name: string; query: string };
