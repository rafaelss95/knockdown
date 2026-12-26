import type { ReactNode } from 'react';
import { useState } from 'react';
import type { SelectOption } from '#source/client/design-system/select';
import type { FormSubmit } from '#source/client/forms';
import type { ListFilter, ListRanges } from '#source/contract/shared';
import type { KnownPlace } from '#source/domain/neighborhood';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import { SheetForm } from '#source/client/design-system/dialog';
import { MultipleSelectField } from '#source/client/design-system/multiple-select-field';
import { NumberField } from '#source/client/design-system/number-field';
import { RangeSliderField } from '#source/client/design-system/range-slider-field';
import { labelsOf } from '#source/client/design-system/select';
import { SelectField } from '#source/client/design-system/select-field';
import { SliderField } from '#source/client/design-system/slider-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import {
  columnOptions,
  kindOptions,
  saleTypeOptions,
} from '#source/client/features/common/select-options';
import {
  ANY_VALUE,
  chosenStatuses,
  standingOptions,
  verdictOptions,
} from '#source/client/features/lots/filter-choices';
import {
  cityChoices,
  keptNeighborhoods,
  neighborhoodChoices,
  stateChoices,
} from '#source/client/features/lots/place-choices';
import {
  countToField,
  formatWholeArea,
  formatWholeMoney,
  formatWholePercent,
} from '#source/client/format';
import { formQuery, submittedForm } from '#source/client/forms';
import { useNavigate } from '#source/client/navigate';
import { screenCopy } from '#source/client/texts/screen-copy';
import { atLeastText, choiceSummary } from '#source/client/texts/sentences';
import {
  ListQueryName,
  floorKindList,
  listFilterFrom,
  listQuery,
} from '#source/contract/list-query';
import { FLOOR_DIGIT_COUNT } from '#source/domain/lot';

const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const PRICE_STEP_IN_CENTS = 500_000;
const AREA_STEP_IN_SQUARE_DECIMETERS = 500;
const CHECKED_VALUE = 'true';
const COUNT_CHOICE_COUNT = 4;
const countOptions: ReadonlyArray<SelectOption> = [
  { label: screenCopy.filter.anyCount, value: ANY_VALUE },
  ...Array.from({ length: COUNT_CHOICE_COUNT }, (_item, index) => ({
    label: atLeastText(index + 1),
    value: String(index + 1),
  })),
];

function PlaceFields(props: PlaceFieldsProps): ReactNode {
  const [state, setState] = useState(props.state);
  const [cities, setCities] = useState(props.cities);
  const [neighborhoods, setNeighborhoods] = useState(props.neighborhoods);
  return (
    <>
      <SelectField
        label={screenCopy.address.state}
        name={ListQueryName.STATE}
        onChange={(value) => {
          setState(value);
          setCities([]);
          setNeighborhoods([]);
        }}
        options={[
          { label: screenCopy.filter.anyCount, value: ANY_VALUE },
          ...stateChoices(props.places, state),
        ]}
        value={state}
      />
      <MultipleSelectField
        label={screenCopy.address.city}
        name={ListQueryName.CITY}
        onChange={(values) => {
          setCities(values);
          setNeighborhoods(keptNeighborhoods(props.places, state, values, neighborhoods));
        }}
        options={cityChoices(props.places, state, cities)}
        summary={choiceSummary}
        values={cities}
      />
      <MultipleSelectField
        label={screenCopy.address.neighborhood}
        name={ListQueryName.NEIGHBORHOOD}
        onChange={setNeighborhoods}
        options={neighborhoodChoices(props.places, state, cities, neighborhoods)}
        summary={choiceSummary}
        values={neighborhoods}
      />
    </>
  );
}

export function FilterForm(props: FilterFormProps): ReactNode {
  const navigate = useNavigate();
  const submit = (event: FormSubmit): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    props.onDone();
    const query = listQuery({
      ...filter,
      order: props.filter.order,
      statuses: chosenStatuses(filter.statuses),
    });
    navigate(props.listPath(query));
  };
  return (
    <SheetForm
      actions={
        <>
          <Button look={ButtonLook.SECONDARY} onClick={props.onDone}>
            {copy.action.cancel}
          </Button>
          <Button isSubmit>{screenCopy.filter.apply}</Button>
        </>
      }
      onSubmit={submit}
    >
      <StandingFilters filter={props.filter} />
      <PropertyFilters filter={props.filter} />
      <RangeFilters filter={props.filter} ranges={props.ranges} />
      <PlaceFields
        cities={props.filter.cities}
        neighborhoods={props.filter.neighborhoods}
        places={props.places}
        state={props.filter.state}
      />
      <SaleFilters filter={props.filter} />
    </SheetForm>
  );
}

function floorOf(value: number, step: number): number {
  return Math.floor(value / step) * step;
}

function ceilingOf(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

function StandingFilters({ filter }: FilterPartProps): ReactNode {
  return (
    <>
      <MultipleSelectField
        defaultValues={filter.verdicts}
        label={screenCopy.verdict.title}
        name={ListQueryName.VERDICT}
        options={verdictOptions}
        summary={(values) => choiceSummary(labelsOf(verdictOptions, values))}
      />
      <MultipleSelectField
        defaultValues={filter.columns}
        label={copy.funnel.stage}
        name={ListQueryName.COLUMN}
        options={columnOptions}
        summary={(values) => choiceSummary(labelsOf(columnOptions, values))}
      />
      <MultipleSelectField
        defaultValues={filter.statuses}
        label={copy.common.status}
        name={ListQueryName.STATUS}
        options={standingOptions}
        summary={(values) => choiceSummary(labelsOf(standingOptions, values))}
      />
      <NumberField
        defaultValue={countToField(filter.auctionDayCount)}
        label={screenCopy.filter.auctionDays}
        name={ListQueryName.AUCTION_DAYS}
      />
      <CheckboxField
        isDefaultChecked={filter.isAwaitingMyVote}
        label={screenCopy.filter.awaitingMyVote}
        name={ListQueryName.AWAITING_MY_VOTE}
        value={CHECKED_VALUE}
      />
    </>
  );
}

function PropertyFilters({ filter }: FilterPartProps): ReactNode {
  const [kinds, setKinds] = useState<ReadonlyArray<string>>(filter.kinds);
  return (
    <>
      <MultipleSelectField
        defaultValues={filter.kinds}
        label={screenCopy.property.kind}
        name={ListQueryName.KIND}
        onChange={setKinds}
        options={kindOptions}
        summary={(values) => choiceSummary(labelsOf(kindOptions, values))}
      />
      <SelectField
        defaultValue={countToField(filter.minimumBedroomCount)}
        label={screenCopy.filter.bedrooms}
        name={ListQueryName.BEDROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countToField(filter.minimumBathroomCount)}
        label={screenCopy.filter.bathrooms}
        name={ListQueryName.BATHROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countToField(filter.minimumParkingSpaceCount)}
        label={screenCopy.property.garage}
        name={ListQueryName.PARKING}
        options={countOptions}
      />
      {kinds.length === 0 || floorKindList().some((kind) => kinds.includes(kind)) ? (
        <FloorFilters filter={filter} />
      ) : null}
    </>
  );
}

function RangeFilters({ filter, ranges }: RangeFiltersProps): ReactNode {
  const price = ranges.priceInCents;
  const area = ranges.areaInSquareDecimeters;
  return (
    <>
      <RangeSliderField
        format={formatWholeArea}
        high={
          filter.maximumAreaInSquareDecimeters ??
          ceilingOf(area.maximum, AREA_STEP_IN_SQUARE_DECIMETERS)
        }
        highLabel={screenCopy.filter.maximumArea}
        highName={ListQueryName.MAXIMUM_AREA}
        label={screenCopy.filter.area}
        low={
          filter.minimumAreaInSquareDecimeters ??
          floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)
        }
        lowLabel={screenCopy.filter.minimumArea}
        lowName={ListQueryName.MINIMUM_AREA}
        maximum={ceilingOf(area.maximum, AREA_STEP_IN_SQUARE_DECIMETERS)}
        minimum={floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)}
        step={AREA_STEP_IN_SQUARE_DECIMETERS}
        unit={SQUARE_DECIMETERS_PER_SQUARE_METER}
      />
      <RangeSliderField
        format={formatWholeMoney}
        high={filter.maximumPriceInCents ?? ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        highLabel={screenCopy.filter.maximumPrice}
        highName={ListQueryName.MAXIMUM_PRICE}
        label={screenCopy.filter.price}
        low={filter.minimumPriceInCents ?? floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        lowLabel={screenCopy.filter.minimumPrice}
        lowName={ListQueryName.MINIMUM_PRICE}
        maximum={ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        minimum={floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        step={PRICE_STEP_IN_CENTS}
        unit={CENTS_PER_REAL}
      />
      <DiscountFilter filter={filter} ranges={ranges} />
    </>
  );
}

function FloorFilters({ filter }: FilterPartProps): ReactNode {
  return (
    <>
      <NumberField
        defaultValue={countToField(filter.floorNumber)}
        hint={screenCopy.property.floorHint}
        label={screenCopy.property.floor}
        maximumLength={FLOOR_DIGIT_COUNT}
        name={ListQueryName.FLOOR}
        placeholder={screenCopy.filter.anyCount}
      />
      <CheckboxField
        isDefaultChecked={filter.hasElevator}
        label={screenCopy.filter.elevatorChip}
        name={ListQueryName.ELEVATOR}
        value={CHECKED_VALUE}
      />
    </>
  );
}

function SaleFilters({ filter }: FilterPartProps): ReactNode {
  return (
    <>
      <MultipleSelectField
        defaultValues={filter.saleTypes}
        label={screenCopy.saleTerms.type}
        name={ListQueryName.SALE_TYPE}
        options={saleTypeOptions}
        summary={(values) => choiceSummary(labelsOf(saleTypeOptions, values))}
      />
      <CheckboxField
        isDefaultChecked={filter.isUnknownKept}
        label={screenCopy.filter.keepUnknown}
        name={ListQueryName.UNKNOWN_KEPT}
        value={CHECKED_VALUE}
      />
      <Paragraph size={TextSize.CAPTION} tone={Emphasis.FAINT}>
        {screenCopy.filter.keepUnknownHelp}
      </Paragraph>
    </>
  );
}

function DiscountFilter({ filter, ranges }: RangeFiltersProps): ReactNode {
  return (
    <SliderField
      defaultValue={filter.minimumDiscountInBasisPoints ?? 0}
      format={formatWholePercent}
      label={screenCopy.filter.minimumDiscount}
      maximum={ceilingOf(ranges.discountInBasisPoints.maximum, BASIS_POINTS_PER_PERCENT)}
      minimum={0}
      name={ListQueryName.MINIMUM_DISCOUNT}
      step={BASIS_POINTS_PER_PERCENT}
      unit={BASIS_POINTS_PER_PERCENT}
    />
  );
}

type PlaceFieldsProps = {
  cities: ReadonlyArray<string>;
  neighborhoods: ReadonlyArray<string>;
  places: ReadonlyArray<KnownPlace>;
  state: string;
};

type FilterFormProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
  onDone: () => void;
  places: ReadonlyArray<KnownPlace>;
  ranges: ListRanges;
};

type RangeFiltersProps = { filter: ListFilter; ranges: ListRanges };

type FilterPartProps = { filter: ListFilter };
