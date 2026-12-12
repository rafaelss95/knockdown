import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { SelectOption } from '#source/client/design-system/select';
import type { FormSubmit } from '#source/client/forms';
import type { ListSearchView } from '#source/contract/api';
import type { ListFilter, ListRanges } from '#source/contract/shared';
import type { KnownPlace } from '#source/domain/neighborhood';
import { copy } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button, ButtonLook, ChipButton } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import {
  Dialog,
  DialogForm,
  Sheet,
  SheetForm,
  SheetSide,
} from '#source/client/design-system/dialog';
import { PlusIcon, TrashIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Menu, MenuTriggerLook } from '#source/client/design-system/menu';
import { MultipleSelectField } from '#source/client/design-system/multiple-select-field';
import { NumberField } from '#source/client/design-system/number-field';
import { RangeSliderField } from '#source/client/design-system/range-slider-field';
import { labelsOf, MultipleSelect, Select, SelectLook } from '#source/client/design-system/select';
import { SelectField } from '#source/client/design-system/select-field';
import { SliderField } from '#source/client/design-system/slider-field';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { kindOptions, saleTypeOptions } from '#source/client/features/common/select-options';
import {
  cityChoices,
  keptNeighborhoods,
  neighborhoodChoices,
  stateChoices,
} from '#source/client/features/lots/place-choices';
import { filterChips } from '#source/client/filter-chips';
import { formatWholeArea, formatWholeMoney, formatWholePercent } from '#source/client/format';
import { formQuery, formText, submittedForm } from '#source/client/forms';
import { useListSearches } from '#source/client/saved-searches';
import {
  lotOrderLabel,
  lotStatusLabel,
  funnelColumnLabel,
  verdictLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  atLeastText,
  auctionSoonText,
  choiceSummary,
  filterCountText,
  removeSearchText,
  sortText,
} from '#source/client/texts/sentences';
import {
  floorKindList,
  listFilterFrom,
  listQuery,
  ListQueryName,
  lotOrderList,
} from '#source/contract/list-query';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { funnelColumns } from '#source/domain/funnel';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { Verdict } from '#source/domain/verdict';

const FIRST_PAGE_NUMBER = 1;
const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const PRICE_STEP_IN_CENTS = 500_000;
const AREA_STEP_IN_SQUARE_DECIMETERS = 500;
const SOON_DAY_COUNT = 7;
const CHECKED_VALUE = 'true';
const ANY_VALUE = '';
const verdicts = [
  Verdict.WORTHWHILE,
  Verdict.BELOW_TARGET,
  Verdict.INCOMPLETE,
  Verdict.LOSS,
] as const;
const verdictOptions = verdicts.map((verdict) => ({
  label: verdictLabel(verdict),
  value: verdict,
}));
const columnOptions = funnelColumns.map((column) => ({
  label: funnelColumnLabel(column),
  value: column,
}));
const standingOptions = lotStatuses.map((status: LotStatus) => ({
  label: lotStatusLabel(status),
  value: status,
}));
const COUNT_CHOICE_COUNT = 4;
const FLOOR_DIGIT_COUNT = 2;
const countOptions: readonly SelectOption[] = [
  { label: screenCopy.filter.anyCount, value: ANY_VALUE },
  ...Array.from({ length: COUNT_CHOICE_COUNT }, (_, index) => ({
    label: atLeastText(index + 1),
    value: String(index + 1),
  })),
];

export function FilterBar(props: FilterBarProps): ReactNode {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const go = (filter: ListFilter): void => {
    void navigate(props.listPath(listQuery(filter, FIRST_PAGE_NUMBER)));
  };
  const filterCount = filterChips(props.filter).length;
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.MEDIUM}
      isWrapped
      justify={Justification.BETWEEN}
      smallScreenLayout={SmallScreenLayout.COLUMN}
    >
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
        {props.search}
        <MultipleSelect
          badge={countBadge}
          isActive={props.filter.verdicts.length > 0}
          label={screenCopy.verdict.title}
          look={SelectLook.CHIP}
          name={ListQueryName.VERDICT}
          onChange={(values) => {
            go({ ...props.filter, verdicts: chosenAll(verdicts, values) });
          }}
          options={verdictOptions}
          summary={() => screenCopy.verdict.title}
          values={props.filter.verdicts}
        />
        <MultipleSelect
          badge={countBadge}
          isActive={props.filter.columns.length > 0}
          label={copy.funnel.stage}
          look={SelectLook.CHIP}
          name={ListQueryName.COLUMN}
          onChange={(values) => {
            go({ ...props.filter, columns: chosenAll(funnelColumns, values) });
          }}
          options={columnOptions}
          summary={() => copy.funnel.stage}
          values={props.filter.columns}
        />
        <MultipleSelect
          badge={(values) => (values.includes(LotStatus.ARCHIVED) ? countBadge(values) : null)}
          isActive={props.filter.statuses.includes(LotStatus.ARCHIVED)}
          label={copy.common.status}
          look={SelectLook.CHIP}
          name={ListQueryName.STATUS}
          onChange={(values) => {
            go({ ...props.filter, statuses: chosenStatuses(values) });
          }}
          options={standingOptions}
          summary={() => copy.common.status}
          values={props.filter.statuses}
        />
        <Select
          isActive={props.filter.auctionDayCount != null}
          label={screenCopy.filter.auctionDays}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, auctionDayCount: value === ANY_VALUE ? null : SOON_DAY_COUNT });
          }}
          options={[
            { label: screenCopy.filter.anyChoice, value: ANY_VALUE },
            { label: auctionSoonText(SOON_DAY_COUNT), value: String(SOON_DAY_COUNT) },
          ]}
          summary={() => auctionSoonText(SOON_DAY_COUNT)}
          value={props.filter.auctionDayCount == null ? ANY_VALUE : String(SOON_DAY_COUNT)}
        />
        <ChipButton
          badge={filterCount === 0 ? null : String(filterCount)}
          isActive={filterCount > 0}
          isExpanded={isOpen}
          label={filterCountText(filterCount)}
          onClick={() => {
            setIsOpen(true);
          }}
        >
          {screenCopy.filter.title}
        </ChipButton>
        <MySearches filter={props.filter} groupId={props.groupId} listPath={props.listPath} />
      </Stack>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL}>
        <LotSort filter={props.filter} listPath={props.listPath} />
        {props.selectToggle}
      </Stack>
      <Sheet
        hasFooter
        isCloseShown={false}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route="filters"
        side={SheetSide.LEFT}
        title={screenCopy.filter.title}
      >
        <FilterForm
          filter={props.filter}
          listPath={props.listPath}
          onDone={() => {
            setIsOpen(false);
          }}
          places={props.places}
          ranges={props.ranges}
        />
      </Sheet>
    </Stack>
  );
}

function MySearches(props: MySearchesProps): ReactNode {
  const notify = useNotify();
  const listSearches = useListSearches(props.groupId);
  const [isSaving, setIsSaving] = useState(false);
  const [removing, setRemoving] = useState<ListSearchView | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const submit = async (event: FormSubmit): Promise<void> => {
    const name = formText(submittedForm(event), 'searchName').trim();
    if (name.length === 0) {
      return;
    }
    setIsBusy(true);
    const query = listQuery(props.filter, FIRST_PAGE_NUMBER).toString();
    const isSaved = await listSearches.save({ name, query });
    setIsBusy(false);
    if (isSaved) {
      setIsSaving(false);
      notify(screenCopy.search.saved);
      return;
    }
    notify(screenCopy.search.saveFailed, Tone.DANGER);
  };
  const remove = async (search: ListSearchView): Promise<boolean> => {
    setIsBusy(true);
    const isRemoved = await listSearches.remove(search.id);
    setIsBusy(false);
    if (isRemoved) {
      notify(screenCopy.search.removed);
      return true;
    }
    notify(screenCopy.search.removeFailed, Tone.DANGER);
    return false;
  };
  return (
    <>
      <Menu.Root label={screenCopy.search.title} look={MenuTriggerLook.CHIP}>
        {listSearches.searches.length === 0 ? (
          <Menu.Note>{screenCopy.search.empty}</Menu.Note>
        ) : (
          listSearches.searches.map((search) => (
            <Menu.Link
              href={props.listPath(new URLSearchParams(search.query))}
              key={search.id}
              secondaryAction={{
                icon: TrashIcon,
                label: copy.action.remove,
                onClick: () => {
                  setRemoving(search);
                },
              }}
            >
              {search.name}
            </Menu.Link>
          ))
        )}
        <Menu.Divider />
        <Menu.Action
          icon={PlusIcon}
          onClick={() => {
            setIsSaving(true);
          }}
        >
          {screenCopy.search.add}
        </Menu.Action>
      </Menu.Root>
      <Dialog
        isCloseShown={false}
        isOpen={isSaving}
        onOpenChange={setIsSaving}
        route="save-search"
        title={screenCopy.search.add}
      >
        <DialogForm.Root
          actions={
            <>
              <DialogForm.Cancel
                onClick={() => {
                  setIsSaving(false);
                }}
              />
              <Button isBusy={isBusy} isSubmit>
                {copy.action.save}
              </Button>
            </>
          }
          onSubmit={submit}
        >
          <TextField
            hint={screenCopy.search.hint}
            isRequired
            label={screenCopy.search.name}
            maximumLength={textLimits[TextKind.NAME].maximumLength}
            name="searchName"
          />
        </DialogForm.Root>
      </Dialog>
      <AlertDialog
        isBusy={isBusy}
        isOpen={removing != null}
        onCancel={() => {
          setRemoving(null);
        }}
        onConfirm={async () => {
          if (removing != null && (await remove(removing))) {
            setRemoving(null);
            return true;
          }
          return false;
        }}
        text={removeSearchText(removing?.name ?? '')}
        title={screenCopy.search.remove}
      />
    </>
  );
}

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

function FilterForm(props: FilterFormProps): ReactNode {
  const navigate = useNavigate();
  const [kinds, setKinds] = useState<readonly string[]>(props.filter.kinds);
  const submit = (event: FormSubmit): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    props.onDone();
    void navigate(
      props.listPath(
        listQuery(
          { ...filter, order: props.filter.order, statuses: chosenStatuses(filter.statuses) },
          FIRST_PAGE_NUMBER,
        ),
      ),
    );
  };
  const price = props.ranges.priceInCents;
  const area = props.ranges.areaInSquareDecimeters;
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
      <MultipleSelectField
        defaultValues={props.filter.verdicts}
        label={screenCopy.verdict.title}
        name={ListQueryName.VERDICT}
        options={verdictOptions}
        summary={(values) => choiceSummary(labelsOf(verdictOptions, values))}
      />
      <MultipleSelectField
        defaultValues={props.filter.columns}
        label={copy.funnel.stage}
        name={ListQueryName.COLUMN}
        options={columnOptions}
        summary={(values) => choiceSummary(labelsOf(columnOptions, values))}
      />
      <MultipleSelectField
        defaultValues={props.filter.statuses}
        label={copy.common.status}
        name={ListQueryName.STATUS}
        options={standingOptions}
        summary={(values) => choiceSummary(labelsOf(standingOptions, values))}
      />
      <NumberField
        defaultValue={countText(props.filter.auctionDayCount)}
        label={screenCopy.filter.auctionDays}
        name={ListQueryName.AUCTION_DAYS}
      />
      <CheckboxField
        isDefaultChecked={props.filter.isAwaitingMyVote}
        label={screenCopy.filter.awaitingMyVote}
        name={ListQueryName.AWAITING_MY_VOTE}
        value={CHECKED_VALUE}
      />
      <MultipleSelectField
        defaultValues={props.filter.kinds}
        label={screenCopy.property.kind}
        name={ListQueryName.KIND}
        onChange={setKinds}
        options={kindOptions}
        summary={(values) => choiceSummary(labelsOf(kindOptions, values))}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumBedroomCount)}
        label={screenCopy.filter.bedroomsMinimum}
        name={ListQueryName.BEDROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumBathroomCount)}
        label={screenCopy.filter.bathroomsMinimum}
        name={ListQueryName.BATHROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumParkingSpaceCount)}
        label={screenCopy.property.garage}
        name={ListQueryName.PARKING}
        options={countOptions}
      />
      {kinds.length === 0 || floorKindList().some((kind) => kinds.includes(kind)) ? (
        <>
          <NumberField
            defaultValue={countText(props.filter.floorNumber)}
            hint={screenCopy.property.floorHint}
            label={screenCopy.property.floor}
            maximumLength={FLOOR_DIGIT_COUNT}
            name={ListQueryName.FLOOR}
            placeholder={screenCopy.filter.anyCount}
          />
          <CheckboxField
            isDefaultChecked={props.filter.hasElevator}
            label={screenCopy.filter.elevatorChip}
            name={ListQueryName.ELEVATOR}
            value={CHECKED_VALUE}
          />
        </>
      ) : null}
      <RangeSliderField
        format={formatWholeArea}
        high={
          props.filter.maximumAreaInSquareDecimeters ??
          ceilingOf(area.maximum, AREA_STEP_IN_SQUARE_DECIMETERS)
        }
        highLabel={screenCopy.filter.maximumArea}
        highName={ListQueryName.MAXIMUM_AREA}
        label={screenCopy.filter.area}
        low={
          props.filter.minimumAreaInSquareDecimeters ??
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
        high={props.filter.maximumPriceInCents ?? ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        highLabel={screenCopy.filter.maximumPrice}
        highName={ListQueryName.MAXIMUM_PRICE}
        label={screenCopy.filter.price}
        low={props.filter.minimumPriceInCents ?? floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        lowLabel={screenCopy.filter.minimumPrice}
        lowName={ListQueryName.MINIMUM_PRICE}
        maximum={ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        minimum={floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        step={PRICE_STEP_IN_CENTS}
        unit={CENTS_PER_REAL}
      />
      <SliderField
        defaultValue={props.filter.minimumDiscountInBasisPoints ?? 0}
        format={formatWholePercent}
        label={screenCopy.filter.minimumDiscount}
        maximum={ceilingOf(props.ranges.discountInBasisPoints.maximum, BASIS_POINTS_PER_PERCENT)}
        minimum={0}
        name={ListQueryName.MINIMUM_DISCOUNT}
        step={BASIS_POINTS_PER_PERCENT}
        unit={BASIS_POINTS_PER_PERCENT}
      />
      <PlaceFields
        cities={props.filter.cities}
        neighborhoods={props.filter.neighborhoods}
        places={props.places}
        state={props.filter.state}
      />
      <MultipleSelectField
        defaultValues={props.filter.saleTypes}
        label={screenCopy.saleTerms.type}
        name={ListQueryName.SALE_TYPE}
        options={saleTypeOptions}
        summary={(values) => choiceSummary(labelsOf(saleTypeOptions, values))}
      />
      <CheckboxField
        isDefaultChecked={props.filter.isUnknownKept}
        label={screenCopy.filter.keepUnknown}
        name={ListQueryName.UNKNOWN_KEPT}
        value={CHECKED_VALUE}
      />
      <Paragraph size={TextSize.CAPTION} tone={Emphasis.FAINT}>
        {screenCopy.filter.keepUnknownHelp}
      </Paragraph>
    </SheetForm>
  );
}

function LotSort(props: LotSortProps): ReactNode {
  const navigate = useNavigate();
  const options = lotOrderList().map((order) => ({ label: lotOrderLabel(order), value: order }));
  return (
    <Select
      label={screenCopy.filter.sort}
      look={SelectLook.INLINE}
      onChange={(value) => {
        const order = enumValue(lotOrderList(), value) ?? props.filter.order;
        void navigate(props.listPath(listQuery({ ...props.filter, order }, FIRST_PAGE_NUMBER)));
      }}
      options={options}
      summary={(values) => sortText(labelsOf(options, values)[0] ?? '')}
      value={props.filter.order}
    />
  );
}

function chosenStatuses(values: readonly string[]): readonly LotStatus[] {
  const chosen = chosenAll(lotStatuses, values);
  return chosen.length === 0 ? lotStatuses : chosen;
}

function chosenAll<T extends string>(
  options: readonly T[],
  values: readonly string[],
): readonly T[] {
  return options.filter((option) => values.includes(option));
}

function countBadge(values: readonly string[]): string | null {
  return values.length === 0 ? null : String(values.length);
}

function countText(count: number | null): string {
  return count == null ? '' : String(count);
}

function floorOf(value: number, step: number): number {
  return Math.floor(value / step) * step;
}

function ceilingOf(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

type PlaceFieldsProps = {
  cities: readonly string[];
  neighborhoods: readonly string[];
  places: readonly KnownPlace[];
  state: string;
};

type MySearchesProps = {
  filter: ListFilter;
  groupId: string;
  listPath: (query: URLSearchParams) => string;
};

type FilterBarProps = {
  filter: ListFilter;
  groupId: string;
  listPath: (query: URLSearchParams) => string;
  places: readonly KnownPlace[];
  ranges: ListRanges;
  search: ReactNode;
  selectToggle?: ReactNode;
};

type FilterFormProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
  onDone: () => void;
  places: readonly KnownPlace[];
  ranges: ListRanges;
};

type LotSortProps = { filter: ListFilter; listPath: (query: URLSearchParams) => string };
