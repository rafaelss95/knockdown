import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { SelectOption } from '#source/client/design-system/select.tsx';
import type { FormSubmit } from '#source/client/forms.ts';
import type { ListSearchView } from '#source/contract/api.ts';
import type { ListFilter, ListRanges } from '#source/contract/shared.ts';
import { loadCities } from '#source/client/api/places.ts';
import {
  atLeastText,
  auctionSoonText,
  boardColumnLabel,
  choiceSummary,
  copy,
  filterChipText,
  filterCountText,
  lotOrderLabel,
  propertyKindLabel,
  removeSearchText,
  saleTypeLabel,
  sortText,
  stateNameOf,
  verdictLabel,
} from '#source/client/copy.ts';
import { Button, ButtonTone, ChipButton } from '#source/client/design-system/button.tsx';
import { ConfirmModal } from '#source/client/design-system/confirm-dialog.tsx';
import { ModalDialog, Sheet, SheetSide } from '#source/client/design-system/dialog.tsx';
import { CheckboxField } from '#source/client/design-system/fields/checkbox-field.tsx';
import { MultipleSelectField } from '#source/client/design-system/fields/multiple-select-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { RangeSliderField } from '#source/client/design-system/fields/range-slider-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { SliderField } from '#source/client/design-system/fields/slider-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { labelsOf, Select, SelectLook } from '#source/client/design-system/select.tsx';
import { useNotify } from '#source/client/design-system/toast.tsx';
import { Tooltip } from '#source/client/design-system/tooltip.tsx';
import { enumValue } from '#source/client/enums.ts';
import { filterChips } from '#source/client/filter-chips.ts';
import { formatWholeArea, formatWholeMoney, formatWholePercent } from '#source/client/format.ts';
import { formQuery, formText, submittedForm } from '#source/client/forms.ts';
import { useListSearches } from '#source/client/saved-searches.ts';
import {
  floorKindList,
  listFilterFrom,
  listQuery,
  ListQueryName,
  lotOrderList,
} from '#source/contract/list-query.ts';
import { boardColumns } from '#source/domain/board.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { PropertyKind } from '#source/domain/lot.ts';
import { stateCodes } from '#source/domain/place.ts';
import { Verdict } from '#source/domain/verdict.ts';

const FIRST_PAGE_NUMBER = 1;
const MENU_OFFSET_IN_PIXELS = 8;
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
const columnOptions = boardColumns().map((column) => ({
  label: boardColumnLabel(column),
  value: column,
}));
const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));
const COUNT_CHOICE_COUNT = 4;
const FLOOR_DIGIT_COUNT = 2;
const stateOptions: readonly SelectOption[] = [
  { label: copy.anyCount, value: ANY_VALUE },
  ...stateCodes()
    .map((code) => ({ label: stateNameOf(code), value: code }))
    .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR')),
];
const countOptions: readonly SelectOption[] = [
  { label: copy.anyCount, value: ANY_VALUE },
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
    <div className="filter-bar">
      <div className="chip-row">
        {props.search}
        <Select
          label={copy.verdict}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, verdicts: chosenOf(verdicts, value) });
          }}
          isActive={props.filter.verdicts.length > 0}
          options={withAny(verdictOptions)}
          summary={(values) => filterChipText(copy.verdict, firstLabel(verdictOptions, values))}
          value={props.filter.verdicts[0] ?? ANY_VALUE}
        />
        <Select
          label={copy.triage}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, columns: chosenOf(boardColumns(), value) });
          }}
          isActive={props.filter.columns.length > 0}
          options={withAny(columnOptions)}
          summary={(values) => filterChipText(copy.triage, firstLabel(columnOptions, values))}
          value={props.filter.columns[0] ?? ANY_VALUE}
        />
        <Select
          label={copy.filterAuctionDays}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, auctionDayCount: value === ANY_VALUE ? null : SOON_DAY_COUNT });
          }}
          options={[
            { label: copy.anyChoice, value: ANY_VALUE },
            { label: auctionSoonText(SOON_DAY_COUNT), value: String(SOON_DAY_COUNT) },
          ]}
          isActive={props.filter.auctionDayCount != null}
          summary={() => auctionSoonText(SOON_DAY_COUNT)}
          value={props.filter.auctionDayCount == null ? ANY_VALUE : String(SOON_DAY_COUNT)}
        />
        <ChipButton isActive={filterCount > 0} isExpanded={isOpen} onClick={() => setIsOpen(true)}>
          {filterCountText(filterCount)}
        </ChipButton>
        <MySearches filter={props.filter} groupId={props.groupId} listPath={props.listPath} />
      </div>
      <LotSort filter={props.filter} listPath={props.listPath} />
      <Sheet
        hasFooter
        isCloseShown={false}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        side={SheetSide.LEFT}
        title={copy.filters}
      >
        <FilterForm
          filter={props.filter}
          listPath={props.listPath}
          onDone={() => setIsOpen(false)}
          ranges={props.ranges}
        />
      </Sheet>
    </div>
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
    }
    notify(isSaved ? copy.searchSavedHere : copy.searchSaveFailed);
  };
  const remove = async (search: ListSearchView): Promise<boolean> => {
    setIsBusy(true);
    const isRemoved = await listSearches.remove(search.id);
    setIsBusy(false);
    notify(isRemoved ? copy.searchRemoved : copy.searchRemoveFailed);
    return isRemoved;
  };
  return (
    <>
      <Menu.Root>
        <Menu.Trigger className="filter-button">{copy.mySearches}</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            align="start"
            className="menu-positioner"
            sideOffset={MENU_OFFSET_IN_PIXELS}
          >
            <Menu.Popup className="menu-panel groups-panel">
              {listSearches.searches.length === 0 ? (
                <p className="menu-note">{copy.mySearchesEmpty}</p>
              ) : (
                listSearches.searches.map((search) => (
                  <div className="search-choice" key={search.id}>
                    <Menu.LinkItem
                      className="group-choice"
                      closeOnClick
                      href={props.listPath(new URLSearchParams(search.query))}
                    >
                      {search.name}
                    </Menu.LinkItem>
                    <Tooltip label={copy.remove}>
                      <Menu.Item
                        aria-label={copy.remove}
                        className="search-remove"
                        onClick={() => setRemoving(search)}
                      >
                        <Icon kind={IconKind.TRASH} />
                      </Menu.Item>
                    </Tooltip>
                  </div>
                ))
              )}
              <Menu.Separator className="menu-divider" />
              <Menu.Item
                className="group-choice"
                data-tone="action"
                onClick={() => setIsSaving(true)}
              >
                <Icon kind={IconKind.PLUS} />
                {copy.saveThisSearch}
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <ModalDialog
        isCloseShown={false}
        isOpen={isSaving}
        onOpenChange={setIsSaving}
        title={copy.saveThisSearch}
      >
        <form className="dialog-form" onSubmit={(event) => void submit(event)}>
          <TextField
            hint={copy.mySearchesHint}
            isRequired
            label={copy.searchName}
            name="searchName"
          />
          <div className="dialog-actions">
            <Button onClick={() => setIsSaving(false)} tone={ButtonTone.SECONDARY}>
              {copy.cancel}
            </Button>
            <Button isBusy={isBusy} isDisabled={isBusy} isSubmit>
              {copy.save}
            </Button>
          </div>
        </form>
      </ModalDialog>
      <ConfirmModal
        isBusy={isBusy}
        isOpen={removing != null}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing != null && (await remove(removing))) {
            setRemoving(null);
          }
        }}
        text={removeSearchText(removing?.name ?? '')}
        title={copy.removeSearch}
      />
    </>
  );
}

function PlaceFields(props: PlaceFieldsProps): ReactNode {
  const [state, setState] = useState(props.state);
  const [city, setCity] = useState(props.city);
  const [neighborhood, setNeighborhood] = useState(props.neighborhood);
  const [cities, setCities] = useState<StateCities>({ names: [], state: '' });
  useEffect(() => {
    if (state.length === 0) {
      return keepNothing;
    }
    let isCurrent = true;
    void loadCities(state).then((names) => {
      if (isCurrent) {
        setCities({ names, state });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [state]);
  const names = cities.state === state ? cities.names : [];
  return (
    <>
      <SelectField
        label={copy.state}
        name={ListQueryName.STATE}
        onChange={(value) => {
          setState(value);
          setCity('');
          setNeighborhood('');
        }}
        options={stateOptions}
        value={state}
      />
      {names.length > 0 ? (
        <SelectField
          label={copy.city}
          name={ListQueryName.CITY}
          onChange={setCity}
          options={[{ label: copy.anyCount, value: ANY_VALUE }, ...cityOptions(names, city)]}
          value={city}
        />
      ) : (
        <TextField label={copy.city} name={ListQueryName.CITY} onChange={setCity} value={city} />
      )}
      <TextField
        label={copy.neighborhood}
        name={ListQueryName.NEIGHBORHOOD}
        onChange={setNeighborhood}
        value={neighborhood}
      />
    </>
  );
}

function cityOptions(names: readonly string[], chosen: string): readonly SelectOption[] {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
}

function keepNothing(): null {
  return null;
}

function FilterForm(props: FilterFormProps): ReactNode {
  const navigate = useNavigate();
  const [kinds, setKinds] = useState<readonly string[]>(props.filter.kinds);
  const submit = (event: FormSubmit): void => {
    const filter = listFilterFrom(formQuery(submittedForm(event)));
    props.onDone();
    void navigate(
      props.listPath(listQuery({ ...filter, order: props.filter.order }, FIRST_PAGE_NUMBER)),
    );
  };
  const price = props.ranges.priceInCents;
  const area = props.ranges.areaInSquareDecimeters;
  return (
    <form className="filter-form" onSubmit={submit}>
      <div className="filter-fields">
        <MultipleSelectField
          defaultValues={props.filter.verdicts}
          label={copy.verdict}
          name={ListQueryName.VERDICT}
          options={verdictOptions}
          summary={(values) => choiceSummary(labelsOf(verdictOptions, values))}
        />
        <MultipleSelectField
          defaultValues={props.filter.columns}
          label={copy.triageColumn}
          name={ListQueryName.COLUMN}
          options={columnOptions}
          summary={(values) => choiceSummary(labelsOf(columnOptions, values))}
        />
        <NumberField
          defaultValue={countText(props.filter.auctionDayCount)}
          label={copy.filterAuctionDays}
          name={ListQueryName.AUCTION_DAYS}
        />
        <CheckboxField
          isDefaultChecked={props.filter.isAwaitingMyVote}
          label={copy.awaitingMyVote}
          name={ListQueryName.AWAITING_MY_VOTE}
          value={CHECKED_VALUE}
        />
        <MultipleSelectField
          defaultValues={props.filter.kinds}
          label={copy.kind}
          name={ListQueryName.KIND}
          onChange={setKinds}
          options={kindOptions}
          summary={(values) => choiceSummary(labelsOf(kindOptions, values))}
        />
        <SelectField
          defaultValue={countText(props.filter.minimumBedroomCount)}
          label={copy.bedroomsMinimum}
          name={ListQueryName.BEDROOMS}
          options={countOptions}
        />
        <SelectField
          defaultValue={countText(props.filter.minimumBathroomCount)}
          label={copy.bathroomsMinimum}
          name={ListQueryName.BATHROOMS}
          options={countOptions}
        />
        <SelectField
          defaultValue={countText(props.filter.minimumParkingSpaceCount)}
          label={copy.garage}
          name={ListQueryName.PARKING}
          options={countOptions}
        />
        {kinds.length === 0 || floorKindList().some((kind) => kinds.includes(kind)) ? (
          <>
            <NumberField
              defaultValue={countText(props.filter.floorNumber)}
              hint={copy.floorHint}
              label={copy.floor}
              maximumLength={FLOOR_DIGIT_COUNT}
              name={ListQueryName.FLOOR}
              placeholder={copy.anyCount}
            />
            <CheckboxField
              isDefaultChecked={props.filter.hasElevator}
              label={copy.elevatorChip}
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
          highLabel={copy.filterMaximumArea}
          highName={ListQueryName.MAXIMUM_AREA}
          label={copy.filterArea}
          low={
            props.filter.minimumAreaInSquareDecimeters ??
            floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)
          }
          lowLabel={copy.filterMinimumArea}
          lowName={ListQueryName.MINIMUM_AREA}
          maximum={ceilingOf(area.maximum, AREA_STEP_IN_SQUARE_DECIMETERS)}
          minimum={floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)}
          step={AREA_STEP_IN_SQUARE_DECIMETERS}
          unit={SQUARE_DECIMETERS_PER_SQUARE_METER}
        />
        <RangeSliderField
          format={formatWholeMoney}
          high={props.filter.maximumPriceInCents ?? ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
          highLabel={copy.filterMaximumPrice}
          highName={ListQueryName.MAXIMUM_PRICE}
          label={copy.filterPrice}
          low={props.filter.minimumPriceInCents ?? floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
          lowLabel={copy.filterMinimumPrice}
          lowName={ListQueryName.MINIMUM_PRICE}
          maximum={ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
          minimum={floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
          step={PRICE_STEP_IN_CENTS}
          unit={CENTS_PER_REAL}
        />
        <SliderField
          defaultValue={props.filter.minimumDiscountInBasisPoints ?? 0}
          format={formatWholePercent}
          label={copy.minimumDiscount}
          maximum={ceilingOf(props.ranges.discountInBasisPoints.maximum, BASIS_POINTS_PER_PERCENT)}
          minimum={0}
          name={ListQueryName.MINIMUM_DISCOUNT}
          step={BASIS_POINTS_PER_PERCENT}
          unit={BASIS_POINTS_PER_PERCENT}
        />
        <PlaceFields
          city={props.filter.city}
          neighborhood={props.filter.neighborhood}
          state={props.filter.state}
        />
        <MultipleSelectField
          defaultValues={props.filter.saleTypes}
          label={copy.saleType}
          name={ListQueryName.SALE_TYPE}
          options={saleTypeOptions}
          summary={(values) => choiceSummary(labelsOf(saleTypeOptions, values))}
        />
        <CheckboxField
          isDefaultChecked={props.filter.isUnknownKept}
          label={copy.filterKeepUnknown}
          name={ListQueryName.UNKNOWN_KEPT}
          value={CHECKED_VALUE}
        />
        <p className="filter-note">{copy.filterKeepUnknownHelp}</p>
      </div>
      <div className="dialog-actions sheet-actions">
        <Button onClick={props.onDone} tone={ButtonTone.SECONDARY}>
          {copy.cancel}
        </Button>
        <Button isSubmit>{copy.applyFilters}</Button>
      </div>
    </form>
  );
}

function LotSort(props: LotSortProps): ReactNode {
  const navigate = useNavigate();
  const options = lotOrderList().map((order) => ({ label: lotOrderLabel(order), value: order }));
  return (
    <Select
      label={copy.sortLots}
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

function withAny(options: readonly SelectOption[]): readonly SelectOption[] {
  return [{ label: copy.anyChoice, value: ANY_VALUE }, ...options];
}

function chosenOf<T extends string>(options: readonly T[], value: string): readonly T[] {
  const chosen = enumValue(options, value);
  return chosen == null ? [] : [chosen];
}

function firstLabel(options: readonly SelectOption[], values: readonly string[]): string | null {
  const [label] = labelsOf(options, values);
  return label == null ? null : label.toLowerCase();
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
  city: string;
  neighborhood: string;
  state: string;
};

type StateCities = {
  names: readonly string[];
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
  ranges: ListRanges;
  search: ReactNode;
};

type FilterFormProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
  onDone: () => void;
  ranges: ListRanges;
};

type LotSortProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};
