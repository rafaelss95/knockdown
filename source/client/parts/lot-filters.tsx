import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { For } from "solid-js";
import type { ListFilter } from "#source/contract/shared.ts";
import { boardColumnLabel, copy, propertyKindLabel } from "#source/client/copy.ts";
import { formQuery, submittedForm } from "#source/client/forms.ts";
import { groupLotsPath } from "#source/client/paths.ts";
import {
  isFiltering,
  listFilterFrom,
  listQuery,
  ListQueryName,
} from "#source/contract/list-query.ts";
import { boardColumns } from "#source/domain/board.ts";
import { PropertyKind } from "#source/domain/lot.ts";

const FIRST_PAGE_NUMBER = 1;

export function LotFilters(props: LotFiltersProps): JSX.Element {
  const navigate = useNavigate();
  const submit = (event: SubmitEvent): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    navigate(groupLotsPath(props.groupId, listQuery(filter, FIRST_PAGE_NUMBER)));
  };
  return (
    <details class="panel" open={isFiltering(props.filter)}>
      <summary>{copy.filterLots}</summary>
      <form class="form form-inline" onSubmit={submit}>
        <div class="field">
          <label for="filter-column">{copy.boardColumn}</label>
          <select id="filter-column" name={ListQueryName.COLUMN}>
            <option value="">{copy.anyColumn}</option>
            <For each={boardColumns()}>
              {(column) => (
                <option selected={props.filter.column === column} value={column}>
                  {boardColumnLabel(column)}
                </option>
              )}
            </For>
          </select>
        </div>
        <div class="field">
          <label for="filter-kind">{copy.kind}</label>
          <select id="filter-kind" name={ListQueryName.KIND}>
            <option value="">{copy.anyKind}</option>
            <For each={Object.values(PropertyKind)}>
              {(kind) => (
                <option selected={props.filter.kind === kind} value={kind}>
                  {propertyKindLabel(kind)}
                </option>
              )}
            </For>
          </select>
        </div>
        <div class="field">
          <label for="filter-city">{copy.city}</label>
          <input
            defaultValue={props.filter.city}
            id="filter-city"
            name={ListQueryName.CITY}
            type="text"
          />
        </div>
        <label class="check">
          <input
            defaultChecked={props.filter.isAwaitingMyVote}
            name={ListQueryName.AWAITING_MY_VOTE}
            type="checkbox"
            value="true"
          />
          {copy.awaitingMyVote}
        </label>
        <div class="heading-row">
          <button class="button" type="submit">
            {copy.applyFilters}
          </button>
          <a class="button button-quiet" href={groupLotsPath(props.groupId)}>
            {copy.clearFilters}
          </a>
        </div>
      </form>
    </details>
  );
}

type LotFiltersProps = {
  filter: ListFilter;
  groupId: string;
};
