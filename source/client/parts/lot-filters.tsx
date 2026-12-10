import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import type { ListFilter, ListRanges } from "#source/contract/shared.ts";
import {
  boardColumnLabel,
  choiceSummary,
  copy,
  countAtLeastText,
  lotOrderLabel,
  propertyKindLabel,
  saleTypeLabel,
  verdictLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { formatArea, formatPercent, formatWholeMoney } from "#source/client/format.ts";
import { formQuery, submittedForm } from "#source/client/forms.ts";
import { useOutsideClick } from "#source/client/outside-click.ts";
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
const PRICE_STEP_IN_CENTS = 500_000;
const AREA_STEP_IN_SQUARE_DECIMETERS = 500;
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
  const [kinds, setKinds] = createSignal<readonly PropertyKind[]>(props.filter.kinds);
  const submit = (event: SubmitEvent): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    navigate(
      props.listPath(listQuery({ ...filter, order: props.filter.order }, FIRST_PAGE_NUMBER)),
    );
  };
  const form = (): JSX.Element => (
    <form
      class="form filter-form"
      data-layout={props.isSidebar ? "sidebar" : undefined}
      onSubmit={submit}
    >
      <FilterGroup isCollapsible={props.isSidebar} title={copy.filterGroupVerdict}>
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
        <CheckField
          isChecked={props.filter.isAwaitingMyVote}
          label={copy.awaitingMyVote}
          name={ListQueryName.AWAITING_MY_VOTE}
        />
      </FilterGroup>
      <FilterGroup isCollapsible={props.isSidebar} title={copy.filterGroupProperty}>
        <ChoiceGroup
          chosen={props.filter.kinds}
          label={propertyKindLabel}
          legend={copy.kind}
          name={ListQueryName.KIND}
          onChoose={setKinds}
          options={Object.values(PropertyKind)}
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
        <RangeField
          bounds={props.ranges.areaInSquareDecimeters}
          chosen={{
            maximum: props.filter.maximumAreaInSquareDecimeters,
            minimum: props.filter.minimumAreaInSquareDecimeters,
          }}
          format={formatArea}
          label={copy.filterArea}
          maximumLabel={copy.filterMaximumArea}
          maximumName={ListQueryName.MAXIMUM_AREA}
          minimumLabel={copy.filterMinimumArea}
          minimumName={ListQueryName.MINIMUM_AREA}
          step={AREA_STEP_IN_SQUARE_DECIMETERS}
          unit={SQUARE_DECIMETERS_PER_SQUARE_METER}
        />
        <Show when={kinds().includes(PropertyKind.APARTMENT)}>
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
        </Show>
      </FilterGroup>
      <FilterGroup isCollapsible={props.isSidebar} title={copy.filterGroupValues}>
        <RangeField
          bounds={props.ranges.priceInCents}
          chosen={{
            maximum: props.filter.maximumPriceInCents,
            minimum: props.filter.minimumPriceInCents,
          }}
          format={formatWholeMoney}
          label={copy.filterPrice}
          maximumLabel={copy.filterMaximumPrice}
          maximumName={ListQueryName.MAXIMUM_PRICE}
          minimumLabel={copy.filterMinimumPrice}
          minimumName={ListQueryName.MINIMUM_PRICE}
          step={PRICE_STEP_IN_CENTS}
          unit={CENTS_PER_REAL}
        />
        <SliderField
          chosen={props.filter.minimumDiscountInBasisPoints}
          highest={props.ranges.discountInBasisPoints.maximum}
          label={copy.filterMinimumDiscount}
          name={ListQueryName.MINIMUM_DISCOUNT}
          step={BASIS_POINTS_PER_PERCENT}
        />
      </FilterGroup>
      <FilterGroup isCollapsible={props.isSidebar} title={copy.filterGroupAuction}>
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
        <ChoiceGroup
          chosen={props.filter.saleTypes}
          label={saleTypeLabel}
          legend={copy.saleType}
          name={ListQueryName.SALE_TYPE}
          options={Object.values(SaleType)}
        />
        <TextField
          label={copy.filterAuctionDays}
          name={ListQueryName.AUCTION_DAYS}
          isNumeric
          value={inUnits(props.filter.auctionDayCount, 1)}
        />
      </FilterGroup>
      <div class="field">
        <CheckField
          isChecked={props.filter.isUnknownKept}
          label={copy.filterKeepUnknown}
          name={ListQueryName.UNKNOWN_KEPT}
        />
        <p class="muted">{copy.filterKeepUnknownHelp}</p>
      </div>
      <div class="heading-row">
        <button class="button" type="submit">
          {copy.applyFilters}
        </button>
        <a class="button button-quiet" href={props.listPath(new URLSearchParams())}>
          {copy.clearFilters}
        </a>
      </div>
    </form>
  );
  return (
    <Show
      fallback={
        <details class="panel" open={isFiltering(props.filter)}>
          <summary>{copy.filterLots}</summary>
          {form()}
        </details>
      }
      when={props.isSidebar}
    >
      {form()}
    </Show>
  );
}

function FilterGroup(props: FilterGroupProps): JSX.Element {
  return (
    <Show fallback={<div class="form-inline">{props.children}</div>} when={props.isCollapsible}>
      <details class="filter-group" open>
        <summary>{props.title}</summary>
        <div class="filter-group-body">{props.children}</div>
      </details>
    </Show>
  );
}

export function LotSort(props: LotSortProps): JSX.Element {
  const navigate = useNavigate();
  const choose = (text: string): void => {
    const order = enumValue(lotOrderList(), text) ?? LotOrder.VERDICT;
    navigate(props.listPath(listQuery({ ...props.filter, order }, FIRST_PAGE_NUMBER)));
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
  const [chosen, setChosen] = createSignal<readonly T[]>(props.chosen);
  let dropdown: HTMLDetailsElement | null = null;
  useOutsideClick(
    () => dropdown,
    () => dropdown?.removeAttribute("open"),
  );
  const summary = (): string => choiceSummary(chosen().map((option) => props.label(option)));
  const update = (event: Event): void => {
    const list = event.currentTarget;
    if (!(list instanceof HTMLFieldSetElement)) {
      return;
    }
    const checked: T[] = [];
    for (const option of props.options) {
      const input = list.querySelector(`input[value="${option}"]`);
      if (!(input instanceof HTMLInputElement) || !input.checked) {
        continue;
      }
      checked.push(option);
    }
    setChosen(checked);
    props.onChoose?.(checked);
  };
  return (
    <div class="field">
      <span class="label">{props.legend}</span>
      <details
        class="multi-select"
        ref={(element) => {
          dropdown = element;
        }}
      >
        <summary>{summary()}</summary>
        <fieldset class="multi-select-list" onChange={update}>
          <legend class="visually-hidden">{props.legend}</legend>
          <For each={props.options}>
            {(option) => (
              <label class="check">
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
      </details>
    </div>
  );
}

function RangeField(props: RangeFieldProps): JSX.Element {
  const lowest = (): number => Math.floor(props.bounds.minimum / props.step) * props.step;
  const highest = (): number => Math.ceil(props.bounds.maximum / props.step) * props.step;
  const [low, setLow] = createSignal(props.chosen.minimum ?? lowest());
  const [high, setHigh] = createSignal(props.chosen.maximum ?? highest());
  const submitted = (value: number, bound: number): string =>
    value === bound ? "" : String(Math.round(value / props.unit));
  return (
    <div class="field range-field">
      <span class="label">{props.label}</span>
      <p class="range-values">
        {props.format(low())} – {props.format(high())}
      </p>
      <div class="dual-range">
        <input
          aria-label={props.minimumLabel}
          max={highest()}
          min={lowest()}
          onInput={(event) => setLow(Math.min(Number(event.currentTarget.value), high()))}
          step={props.step}
          type="range"
          value={low()}
        />
        <input
          aria-label={props.maximumLabel}
          max={highest()}
          min={lowest()}
          onInput={(event) => setHigh(Math.max(Number(event.currentTarget.value), low()))}
          step={props.step}
          type="range"
          value={high()}
        />
      </div>
      <input name={props.minimumName} type="hidden" value={submitted(low(), lowest())} />
      <input name={props.maximumName} type="hidden" value={submitted(high(), highest())} />
    </div>
  );
}

function SliderField(props: SliderFieldProps): JSX.Element {
  const highest = (): number => Math.ceil(props.highest / props.step) * props.step;
  const [value, setValue] = createSignal(props.chosen ?? 0);
  return (
    <div class="field range-field">
      <label for={`filter-${props.name}`}>{props.label}</label>
      <p class="range-values">{formatPercent(value())}</p>
      <input
        class="slider"
        id={`filter-${props.name}`}
        max={highest()}
        min={0}
        onInput={(event) => setValue(Number(event.currentTarget.value))}
        step={props.step}
        type="range"
        value={value()}
      />
      <input
        name={props.name}
        type="hidden"
        value={value() === 0 ? "" : String(Math.round(value() / props.step))}
      />
    </div>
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
  onChoose?: (chosen: readonly T[]) => void;
  options: readonly T[];
};

type CountFieldProps = {
  chosen: number | null;
  label: string;
  name: ListQueryName;
};

type FilterGroupProps = {
  children: JSX.Element;
  isCollapsible: boolean;
  title: string;
};

type LotFiltersProps = {
  filter: ListFilter;
  isSidebar: boolean;
  listPath: (query: URLSearchParams) => string;
  ranges: ListRanges;
};

type LotSortProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};

type RangeFieldProps = {
  bounds: ListRanges["priceInCents"];
  chosen: RangeChoice;
  format: (value: number) => string;
  label: string;
  maximumLabel: string;
  maximumName: ListQueryName;
  minimumLabel: string;
  minimumName: ListQueryName;
  step: number;
  unit: number;
};

type RangeChoice = {
  maximum: number | null;
  minimum: number | null;
};

type SliderFieldProps = {
  chosen: number | null;
  highest: number;
  label: string;
  name: ListQueryName;
  step: number;
};

type TextFieldProps = {
  isNumeric: boolean;
  label: string;
  name: ListQueryName;
  value: string;
};
