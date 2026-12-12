export enum ListSearchProblem {
  NAME = 'search-name',
}

export function listSearchProblems(search: ListSearch): ListSearchProblem[] {
  return search.name.trim().length === 0 ? [ListSearchProblem.NAME] : [];
}

export type ListSearch = { readonly name: string; readonly query: string };
