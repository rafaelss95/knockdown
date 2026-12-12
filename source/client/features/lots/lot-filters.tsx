import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { SelectOption } from '#source/client/design-system/select';
import type { FormSubmit } from '#source/client/forms';
import type { ListSearchView } from '#source/contract/api';
import type { ListFilter, ListRanges } from '#source/contract/shared';
import {
  atLeastText,
  auctionSoonText,
  choiceSummary,
  copy,
  filterChipText,
  filterCountText,
  lotOrderLabel,
  lotStatusLabel,
  pipelineColumnLabel,
  propertyKindLabel,
  removeSearchText,
  saleTypeLabel,
  sortText,
  stateNameOf,
  verdictLabel,
} from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button, ButtonTone, ChipButton } from '#source/client/design-system/button';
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
import {
  Menu,
  MenuAction,
  MenuLink,
  MenuNote,
  MenuSeparator,
  MenuTriggerLook,
} from '#source/client/design-system/menu';
import { MultipleSelectField } from '#source/client/design-system/multiple-select-field';
import { NumberField } from '#source/client/design-system/number-field';
import { RangeSliderField } from '#source/client/design-system/range-slider-field';
import { labelsOf, MultipleSelect, Select, SelectLook } from '#source/client/design-system/select';
import { SelectField } from '#source/client/design-system/select-field';
import { SliderField } from '#source/client/design-system/slider-field';
import { SuggestionField } from '#source/client/design-system/suggestion-field';
import { TextField } from '#source/client/design-system/text-field';
import { ToastTone, useNotify } from '#source/client/design-system/toast';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useCityNames, useNeighborhoodNames } from '#source/client/features/common/place-names';
import { filterChips } from '#source/client/filter-chips';
import { formatWholeArea, formatWholeMoney, formatWholePercent } from '#source/client/format';
import { formQuery, formText, submittedForm } from '#source/client/forms';
import { useListSearches } from '#source/client/saved-searches';
import {
  floorKindList,
  listFilterFrom,
  listQuery,
  ListQueryName,
  lotOrderList,
} from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { pipelineColumns } from '#source/domain/pipeline';
import { stateCodes } from '#source/domain/place';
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
const columnOptions = pipelineColumns.map((column) => ({
  label: pipelineColumnLabel(column),
  value: column,
}));
const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
const standingOptions = lotStatuses.map((status: LotStatus) => ({
  label: lotStatusLabel(status),
  value: status,
}));
const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));
const COUNT_CHOICE_COUNT = 4;
const FLOOR_DIGIT_COUNT = 2;
const stateOptions: readonly SelectOption[] = [
  { label: copy.filter.anyCount, value: ANY_VALUE },
  ...stateCodes
    .map((code) => ({ label: stateNameOf(code), value: code }))
    .toSorted((one, other) => one.label.localeCompare(other.label, 'pt-BR')),
];
const countOptions: readonly SelectOption[] = [
  { label: copy.filter.anyCount, value: ANY_VALUE },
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
        <Select
          isActive={props.filter.verdicts.length > 0}
          label={copy.verdict.title}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, verdicts: chosenOf(verdicts, value) });
          }}
          options={withAny(verdictOptions)}
          summary={(values) =>
            filterChipText(copy.verdict.title, firstLabel(verdictOptions, values))
          }
          value={props.filter.verdicts[0] ?? ANY_VALUE}
        />
        <Select
          isActive={props.filter.columns.length > 0}
          label={copy.pipeline.triage}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, columns: chosenOf(pipelineColumns, value) });
          }}
          options={withAny(columnOptions)}
          summary={(values) =>
            filterChipText(copy.pipeline.triage, firstLabel(columnOptions, values))
          }
          value={props.filter.columns[0] ?? ANY_VALUE}
        />
        <MultipleSelect
          isActive={props.filter.statuses.includes(LotStatus.ARCHIVED)}
          label={copy.common.status}
          look={SelectLook.CHIP}
          name={ListQueryName.STATUS}
          onChange={(values) => {
            go({ ...props.filter, statuses: chosenStandings(values) });
          }}
          options={standingOptions}
          summary={(values) =>
            filterChipText(
              copy.common.status,
              values.length === 1 ? firstLabel(standingOptions, values) : null,
            )
          }
          values={props.filter.statuses}
        />
        <Select
          isActive={props.filter.auctionDayCount != null}
          label={copy.filter.auctionDays}
          look={SelectLook.CHIP}
          onChange={(value) => {
            go({ ...props.filter, auctionDayCount: value === ANY_VALUE ? null : SOON_DAY_COUNT });
          }}
          options={[
            { label: copy.filter.anyChoice, value: ANY_VALUE },
            { label: auctionSoonText(SOON_DAY_COUNT), value: String(SOON_DAY_COUNT) },
          ]}
          summary={() => auctionSoonText(SOON_DAY_COUNT)}
          value={props.filter.auctionDayCount == null ? ANY_VALUE : String(SOON_DAY_COUNT)}
        />
        <ChipButton isActive={filterCount > 0} isExpanded={isOpen} onClick={() => setIsOpen(true)}>
          {filterCountText(filterCount)}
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
        title={copy.filter.title}
      >
        <FilterForm
          filter={props.filter}
          groupId={props.groupId}
          listPath={props.listPath}
          onDone={() => setIsOpen(false)}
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
      notify(copy.search.saved);
      return;
    }
    notify(copy.search.saveFailed, ToastTone.DANGER);
  };
  const remove = async (search: ListSearchView): Promise<boolean> => {
    setIsBusy(true);
    const isRemoved = await listSearches.remove(search.id);
    setIsBusy(false);
    if (isRemoved) {
      notify(copy.search.removed);
      return true;
    }
    notify(copy.search.removeFailed, ToastTone.DANGER);
    return false;
  };
  return (
    <>
      <Menu label={copy.search.title} look={MenuTriggerLook.CHIP}>
        {listSearches.searches.length === 0 ? (
          <MenuNote>{copy.search.empty}</MenuNote>
        ) : (
          listSearches.searches.map((search) => (
            <MenuLink
              href={props.listPath(new URLSearchParams(search.query))}
              key={search.id}
              secondaryAction={{
                icon: TrashIcon,
                label: copy.action.remove,
                onClick: () => setRemoving(search),
              }}
            >
              {search.name}
            </MenuLink>
          ))
        )}
        <MenuSeparator />
        <MenuAction icon={PlusIcon} onClick={() => setIsSaving(true)}>
          {copy.search.add}
        </MenuAction>
      </Menu>
      <Dialog
        isCloseShown={false}
        isOpen={isSaving}
        onOpenChange={setIsSaving}
        route="save-search"
        title={copy.search.add}
      >
        <DialogForm
          actions={
            <>
              <Button onClick={() => setIsSaving(false)} tone={ButtonTone.SECONDARY}>
                {copy.action.cancel}
              </Button>
              <Button isBusy={isBusy} isSubmit>
                {copy.action.save}
              </Button>
            </>
          }
          onSubmit={(event) => void submit(event)}
        >
          <TextField
            hint={copy.search.hint}
            isRequired
            label={copy.search.name}
            name="searchName"
          />
        </DialogForm>
      </Dialog>
      <AlertDialog
        isBusy={isBusy}
        isOpen={removing != null}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing != null && (await remove(removing))) {
            setRemoving(null);
            return true;
          }
          return false;
        }}
        text={removeSearchText(removing?.name ?? '')}
        title={copy.search.remove}
      />
    </>
  );
}

function PlaceFields(props: PlaceFieldsProps): ReactNode {
  const [state, setState] = useState(props.state);
  const [city, setCity] = useState(props.city);
  const [neighborhood, setNeighborhood] = useState(props.neighborhood);
  const names = useCityNames(state);
  const neighborhoodNames = useNeighborhoodNames(props.groupId, state, city);
  return (
    <>
      <SelectField
        label={copy.address.state}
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
          label={copy.address.city}
          name={ListQueryName.CITY}
          onChange={setCity}
          options={[{ label: copy.filter.anyCount, value: ANY_VALUE }, ...cityOptions(names, city)]}
          value={city}
        />
      ) : (
        <TextField
          label={copy.address.city}
          name={ListQueryName.CITY}
          onChange={setCity}
          value={city}
        />
      )}
      <SuggestionField
        label={copy.address.neighborhood}
        name={ListQueryName.NEIGHBORHOOD}
        onChange={setNeighborhood}
        suggestions={neighborhoodNames}
        suggestionsLabel={copy.address.neighborhoodSuggestions}
        value={neighborhood}
      />
    </>
  );
}

function cityOptions(names: readonly string[], chosen: string): readonly SelectOption[] {
  const all = chosen.length === 0 || names.includes(chosen) ? names : [chosen, ...names];
  return all.map((name) => ({ label: name, value: name }));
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
    <SheetForm
      actions={
        <>
          <Button onClick={props.onDone} tone={ButtonTone.SECONDARY}>
            {copy.action.cancel}
          </Button>
          <Button isSubmit>{copy.filter.apply}</Button>
        </>
      }
      onSubmit={submit}
    >
      <MultipleSelectField
        defaultValues={props.filter.verdicts}
        label={copy.verdict.title}
        name={ListQueryName.VERDICT}
        options={verdictOptions}
        summary={(values) => choiceSummary(labelsOf(verdictOptions, values))}
      />
      <MultipleSelectField
        defaultValues={props.filter.columns}
        label={copy.pipeline.triageColumn}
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
        label={copy.filter.auctionDays}
        name={ListQueryName.AUCTION_DAYS}
      />
      <CheckboxField
        isDefaultChecked={props.filter.isAwaitingMyVote}
        label={copy.filter.awaitingMyVote}
        name={ListQueryName.AWAITING_MY_VOTE}
        value={CHECKED_VALUE}
      />
      <MultipleSelectField
        defaultValues={props.filter.kinds}
        label={copy.property.kind}
        name={ListQueryName.KIND}
        onChange={setKinds}
        options={kindOptions}
        summary={(values) => choiceSummary(labelsOf(kindOptions, values))}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumBedroomCount)}
        label={copy.filter.bedroomsMinimum}
        name={ListQueryName.BEDROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumBathroomCount)}
        label={copy.filter.bathroomsMinimum}
        name={ListQueryName.BATHROOMS}
        options={countOptions}
      />
      <SelectField
        defaultValue={countText(props.filter.minimumParkingSpaceCount)}
        label={copy.property.garage}
        name={ListQueryName.PARKING}
        options={countOptions}
      />
      {kinds.length === 0 || floorKindList().some((kind) => kinds.includes(kind)) ? (
        <>
          <NumberField
            defaultValue={countText(props.filter.floorNumber)}
            hint={copy.property.floorHint}
            label={copy.property.floor}
            maximumLength={FLOOR_DIGIT_COUNT}
            name={ListQueryName.FLOOR}
            placeholder={copy.filter.anyCount}
          />
          <CheckboxField
            isDefaultChecked={props.filter.hasElevator}
            label={copy.filter.elevatorChip}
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
        highLabel={copy.filter.maximumArea}
        highName={ListQueryName.MAXIMUM_AREA}
        label={copy.filter.area}
        low={
          props.filter.minimumAreaInSquareDecimeters ??
          floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)
        }
        lowLabel={copy.filter.minimumArea}
        lowName={ListQueryName.MINIMUM_AREA}
        maximum={ceilingOf(area.maximum, AREA_STEP_IN_SQUARE_DECIMETERS)}
        minimum={floorOf(area.minimum, AREA_STEP_IN_SQUARE_DECIMETERS)}
        step={AREA_STEP_IN_SQUARE_DECIMETERS}
        unit={SQUARE_DECIMETERS_PER_SQUARE_METER}
      />
      <RangeSliderField
        format={formatWholeMoney}
        high={props.filter.maximumPriceInCents ?? ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        highLabel={copy.filter.maximumPrice}
        highName={ListQueryName.MAXIMUM_PRICE}
        label={copy.filter.price}
        low={props.filter.minimumPriceInCents ?? floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        lowLabel={copy.filter.minimumPrice}
        lowName={ListQueryName.MINIMUM_PRICE}
        maximum={ceilingOf(price.maximum, PRICE_STEP_IN_CENTS)}
        minimum={floorOf(price.minimum, PRICE_STEP_IN_CENTS)}
        step={PRICE_STEP_IN_CENTS}
        unit={CENTS_PER_REAL}
      />
      <SliderField
        defaultValue={props.filter.minimumDiscountInBasisPoints ?? 0}
        format={formatWholePercent}
        label={copy.filter.minimumDiscount}
        maximum={ceilingOf(props.ranges.discountInBasisPoints.maximum, BASIS_POINTS_PER_PERCENT)}
        minimum={0}
        name={ListQueryName.MINIMUM_DISCOUNT}
        step={BASIS_POINTS_PER_PERCENT}
        unit={BASIS_POINTS_PER_PERCENT}
      />
      <PlaceFields
        city={props.filter.city}
        groupId={props.groupId}
        neighborhood={props.filter.neighborhood}
        state={props.filter.state}
      />
      <MultipleSelectField
        defaultValues={props.filter.saleTypes}
        label={copy.saleTerms.type}
        name={ListQueryName.SALE_TYPE}
        options={saleTypeOptions}
        summary={(values) => choiceSummary(labelsOf(saleTypeOptions, values))}
      />
      <CheckboxField
        isDefaultChecked={props.filter.isUnknownKept}
        label={copy.filter.keepUnknown}
        name={ListQueryName.UNKNOWN_KEPT}
        value={CHECKED_VALUE}
      />
      <Paragraph size={TextSize.CAPTION} tone={TextTone.FAINT}>
        {copy.filter.keepUnknownHelp}
      </Paragraph>
    </SheetForm>
  );
}

function LotSort(props: LotSortProps): ReactNode {
  const navigate = useNavigate();
  const options = lotOrderList().map((order) => ({ label: lotOrderLabel(order), value: order }));
  return (
    <Select
      label={copy.filter.sort}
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
  return [{ label: copy.filter.anyChoice, value: ANY_VALUE }, ...options];
}

function chosenStandings(values: readonly string[]): readonly LotStatus[] {
  const chosen = lotStatuses.filter((status: LotStatus) => values.includes(status));
  return chosen.length === 0 ? [LotStatus.ACTIVE] : chosen;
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
  groupId: string;
  neighborhood: string;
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
  selectToggle?: ReactNode;
};

type FilterFormProps = {
  filter: ListFilter;
  groupId: string;
  listPath: (query: URLSearchParams) => string;
  onDone: () => void;
  ranges: ListRanges;
};

type LotSortProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};
