import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { For } from "solid-js";
import type { ListFilter } from "#source/contract/shared.ts";
import {
  boardColumnLabel,
  copy,
  countAtLeastText,
  lotOrderLabel,
  propertyKindLabel,
  saleTypeLabel,
  verdictLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { formQuery, submittedForm } from "#source/client/forms.ts";
import { groupLotsPath } from "#source/client/paths.ts";
import {
  isFiltering,
  listFilterFrom,
  listQuery,
  ListQueryName,
  LotOrder,
  lotOrderList,
} from "#source/contract/list-query.ts";
import { boardColumns } from "#source/domain/board.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { Verdict } from "#source/domain/verdict.ts";

const FIRST_PAGE_NUMBER = 1;
const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const LARGEST_ROOM_COUNT = 4;
const roomCounts = Array.from({ length: LARGEST_ROOM_COUNT }, (_, index) => index + 1);
const verdicts = [
  Verdict.WORTHWHILE,
  Verdict.BELOW_TARGET,
  Verdict.INCOMPLETE,
  Verdict.LOSS,
] as const;

export function LotFilters(props: LotFiltersProps): JSX.Element {
  const navigate = useNavigate();
  const submit = (event: SubmitEvent): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    navigate(
      groupLotsPath(
        props.groupId,
        listQuery({ ...filter, order: props.filter.order }, FIRST_PAGE_NUMBER),
      ),
    );
  };
  return (
    <details class="panel" open={isFiltering(props.filter)}>
      <summary>{copy.filterLots}</summary>
      <form class="form filter-form" onSubmit={submit}>
        <ChoiceGroup
          chosen={props.filter.verdicts}
          label={verdictLabel}
          legend={copy.verdict}
          name={ListQueryName.VERDICT}
          options={verdicts}
        />
        <ChoiceGroup
          chosen={props.filter.columns}
          label={boardColumnLabel}
          legend={copy.boardColumn}
          name={ListQueryName.COLUMN}
          options={boardColumns()}
        />
        <ChoiceGroup
          chosen={props.filter.kinds}
          label={propertyKindLabel}
          legend={copy.kind}
          name={ListQueryName.KIND}
          options={Object.values(PropertyKind)}
        />
        <ChoiceGroup
          chosen={props.filter.saleTypes}
          label={saleTypeLabel}
          legend={copy.saleType}
          name={ListQueryName.SALE_TYPE}
          options={Object.values(SaleType)}
        />
        <div class="form-inline">
          <TextField
            label={copy.city}
            name={ListQueryName.CITY}
            isNumeric={false}
            value={props.filter.city}
          />
          <TextField
            label={copy.district}
            name={ListQueryName.DISTRICT}
            isNumeric={false}
            value={props.filter.district}
          />
          <TextField
            label={copy.filterMinimumPrice}
            name={ListQueryName.MINIMUM_PRICE}
            isNumeric
            value={inUnits(props.filter.minimumPriceInCents, CENTS_PER_REAL)}
          />
          <TextField
            label={copy.filterMaximumPrice}
            name={ListQueryName.MAXIMUM_PRICE}
            isNumeric
            value={inUnits(props.filter.maximumPriceInCents, CENTS_PER_REAL)}
          />
          <TextField
            label={copy.filterMinimumArea}
            name={ListQueryName.MINIMUM_AREA}
            isNumeric
            value={inUnits(
              props.filter.minimumAreaInSquareDecimeters,
              SQUARE_DECIMETERS_PER_SQUARE_METER,
            )}
          />
          <TextField
            label={copy.filterMaximumArea}
            name={ListQueryName.MAXIMUM_AREA}
            isNumeric
            value={inUnits(
              props.filter.maximumAreaInSquareDecimeters,
              SQUARE_DECIMETERS_PER_SQUARE_METER,
            )}
          />
          <TextField
            label={copy.filterMinimumDiscount}
            name={ListQueryName.MINIMUM_DISCOUNT}
            isNumeric
            value={inUnits(props.filter.minimumDiscountInBasisPoints, BASIS_POINTS_PER_PERCENT)}
          />
          <TextField
            label={copy.filterAuctionDays}
            name={ListQueryName.AUCTION_DAYS}
            isNumeric
            value={inUnits(props.filter.auctionDayCount, 1)}
          />
          <CountField
            chosen={props.filter.minimumBedroomCount}
            label={copy.filterBedrooms}
            name={ListQueryName.BEDROOMS}
          />
          <CountField
            chosen={props.filter.minimumBathroomCount}
            label={copy.filterBathrooms}
            name={ListQueryName.BATHROOMS}
          />
        </div>
        <fieldset class="choices">
          <legend>{copy.filterApartment}</legend>
          <CheckField
            isChecked={props.filter.isGroundFloor}
            label={copy.filterGroundFloor}
            name={ListQueryName.GROUND_FLOOR}
          />
          <CheckField
            isChecked={props.filter.hasElevator}
            label={copy.filterElevator}
            name={ListQueryName.ELEVATOR}
          />
        </fieldset>
        <CheckField
          isChecked={props.filter.isUnknownKept}
          label={copy.filterKeepUnknown}
          name={ListQueryName.UNKNOWN_KEPT}
        />
        <CheckField
          isChecked={props.filter.isAwaitingMyVote}
          label={copy.awaitingMyVote}
          name={ListQueryName.AWAITING_MY_VOTE}
        />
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

export function LotSort(props: LotFiltersProps): JSX.Element {
  const navigate = useNavigate();
  const choose = (text: string): void => {
    const order = enumValue(lotOrderList(), text) ?? LotOrder.VERDICT;
    navigate(
      groupLotsPath(props.groupId, listQuery({ ...props.filter, order }, FIRST_PAGE_NUMBER)),
    );
  };
  return (
    <div class="sort-row">
      <label for="lot-order">{copy.sortLots}</label>
      <select id="lot-order" onChange={(event) => choose(event.currentTarget.value)}>
        <For each={lotOrderList()}>
          {(order) => (
            <option selected={props.filter.order === order} value={order}>
              {lotOrderLabel(order)}
            </option>
          )}
        </For>
      </select>
    </div>
  );
}

function ChoiceGroup<T extends string>(props: ChoiceGroupProps<T>): JSX.Element {
  return (
    <fieldset class="choices chips">
      <legend>{props.legend}</legend>
      <For each={props.options}>
        {(option) => (
          <label class="chip">
            <input
              defaultChecked={props.chosen.includes(option)}
              name={props.name}
              type="checkbox"
              value={option}
            />
            {props.label(option)}
          </label>
        )}
      </For>
    </fieldset>
  );
}

function TextField(props: TextFieldProps): JSX.Element {
  return (
    <div class="field">
      <label for={`filter-${props.name}`}>{props.label}</label>
      <input
        defaultValue={props.value}
        id={`filter-${props.name}`}
        inputmode={props.isNumeric ? "numeric" : undefined}
        name={props.name}
        type="text"
      />
    </div>
  );
}

function CountField(props: CountFieldProps): JSX.Element {
  return (
    <div class="field">
      <label for={`filter-${props.name}`}>{props.label}</label>
      <select id={`filter-${props.name}`} name={props.name}>
        <option value="">{copy.anyCount}</option>
        <For each={roomCounts}>
          {(count) => (
            <option selected={props.chosen === count} value={String(count)}>
              {countAtLeastText(count)}
            </option>
          )}
        </For>
      </select>
    </div>
  );
}

function CheckField(props: CheckFieldProps): JSX.Element {
  return (
    <label class="check">
      <input defaultChecked={props.isChecked} name={props.name} type="checkbox" value="true" />
      {props.label}
    </label>
  );
}

function inUnits(value: number | null, unit: number): string {
  return value == null ? "" : String(Math.round(value / unit));
}

type CheckFieldProps = {
  isChecked: boolean;
  label: string;
  name: ListQueryName;
};

type ChoiceGroupProps<T extends string> = {
  chosen: readonly T[];
  label: (option: T) => string;
  legend: string;
  name: ListQueryName;
  options: readonly T[];
};

type CountFieldProps = {
  chosen: number | null;
  label: string;
  name: ListQueryName;
};

type LotFiltersProps = {
  filter: ListFilter;
  groupId: string;
};

type TextFieldProps = {
  isNumeric: boolean;
  label: string;
  name: ListQueryName;
  value: string;
};
