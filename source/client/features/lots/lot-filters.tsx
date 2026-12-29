import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ListFilter, ListRanges } from '#source/contract/shared';
import type { KnownPlace } from '#source/domain/neighborhood';
import { copy } from '#source/client/copy';
import { ChipButton } from '#source/client/design-system/chip-button';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { labelsOf, MultipleSelect, Select, SelectLook } from '#source/client/design-system/select';
import { Sheet, SheetSide } from '#source/client/design-system/sheet';
import { enumValue } from '#source/client/enums';
import { columnOptions, optionsOf } from '#source/client/features/common/select-options';
import {
  ANY_VALUE,
  chosenAll,
  chosenStatuses,
  standingOptions,
  verdictOptions,
  verdicts,
} from '#source/client/features/lots/filter-choices';
import { FilterForm } from '#source/client/features/lots/filter-form';
import { MySearches } from '#source/client/features/lots/my-searches';
import { filterChips } from '#source/client/filter-chips';
import { useNavigate } from '#source/client/navigate';
import { lotOrderLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { auctionSoonText, filterCountText, sortText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';
import { listQuery, ListQueryName, lotOrderList } from '#source/contract/list-query';
import { funnelColumns } from '#source/domain/funnel';
import { LotStatus } from '#source/domain/lot-status';

const SOON_DAY_COUNT = 7;

export function FilterBar(props: FilterBarProps): ReactNode {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const go = (filter: ListFilter): void => {
    navigate(props.listPath(listQuery(filter)));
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
        <QuickFilters filter={props.filter} onChange={go} />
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
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
        <LotSort filter={props.filter} listPath={props.listPath} />
        {props.selectToggle}
      </Stack>
      <FilterSheet
        filter={props.filter}
        isOpen={isOpen}
        listPath={props.listPath}
        onOpenChange={setIsOpen}
        places={props.places}
        ranges={props.ranges}
      />
    </Stack>
  );
}

function LotSort(props: LotSortProps): ReactNode {
  const navigate = useNavigate();
  const options = optionsOf(lotOrderList(), lotOrderLabel);
  return (
    <Select
      label={screenCopy.filter.sort}
      look={SelectLook.INLINE}
      onChange={(value) => {
        const order = enumValue(lotOrderList(), value) ?? props.filter.order;
        navigate(props.listPath(listQuery({ ...props.filter, order })));
      }}
      options={options}
      summary={(values) => {
        const [label = ''] = labelsOf(options, values);
        return sortText(label);
      }}
      value={props.filter.order}
    />
  );
}

function countBadge(values: ReadonlyArray<string>): string | null {
  return values.length === 0 ? null : String(values.length);
}

function QuickFilters({ filter, onChange }: QuickFiltersProps): ReactNode {
  return (
    <>
      <MultipleSelect
        badge={countBadge}
        isActive={filter.verdicts.length > 0}
        label={screenCopy.verdict.title}
        look={SelectLook.CHIP}
        name={ListQueryName.VERDICT}
        onChange={(values) => {
          onChange({ ...filter, verdicts: chosenAll(verdicts, values) });
        }}
        options={verdictOptions}
        summary={() => screenCopy.verdict.title}
        values={filter.verdicts}
      />
      <MultipleSelect
        badge={countBadge}
        isActive={filter.columns.length > 0}
        label={copy.funnel.stage}
        look={SelectLook.CHIP}
        name={ListQueryName.COLUMN}
        onChange={(values) => {
          onChange({ ...filter, columns: chosenAll(funnelColumns, values) });
        }}
        options={columnOptions}
        summary={() => copy.funnel.stage}
        values={filter.columns}
      />
      <MultipleSelect
        badge={(values) => (values.includes(LotStatus.ARCHIVED) ? countBadge(values) : null)}
        isActive={filter.statuses.includes(LotStatus.ARCHIVED)}
        label={copy.common.status}
        look={SelectLook.CHIP}
        name={ListQueryName.STATUS}
        onChange={(values) => {
          onChange({ ...filter, statuses: chosenStatuses(values) });
        }}
        options={standingOptions}
        summary={() => copy.common.status}
        values={filter.statuses}
      />
      <SoonFilter filter={filter} onChange={onChange} />
    </>
  );
}

function SoonFilter({ filter, onChange }: QuickFiltersProps): ReactNode {
  return (
    <Select
      isActive={filter.auctionDayCount != null}
      label={auctionSoonText(SOON_DAY_COUNT)}
      look={SelectLook.CHIP}
      onChange={(value) => {
        onChange({ ...filter, auctionDayCount: value === ANY_VALUE ? null : SOON_DAY_COUNT });
      }}
      options={[
        { label: screenCopy.filter.anyChoice, value: ANY_VALUE },
        { label: auctionSoonText(SOON_DAY_COUNT), value: String(SOON_DAY_COUNT) },
      ]}
      summary={() => auctionSoonText(SOON_DAY_COUNT)}
      value={filter.auctionDayCount == null ? ANY_VALUE : String(SOON_DAY_COUNT)}
    />
  );
}

function FilterSheet(props: FilterSheetProps): ReactNode {
  return (
    <Sheet
      hasFooter
      isCloseShown={false}
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      route={DialogName.FILTERS}
      side={SheetSide.LEFT}
      title={screenCopy.filter.title}
    >
      <FilterForm
        filter={props.filter}
        listPath={props.listPath}
        onDone={() => {
          props.onOpenChange(false);
        }}
        places={props.places}
        ranges={props.ranges}
      />
    </Sheet>
  );
}

type FilterBarProps = {
  filter: ListFilter;
  groupId: string;
  listPath: (query: URLSearchParams) => string;
  places: ReadonlyArray<KnownPlace>;
  ranges: ListRanges;
  search: ReactNode;
  selectToggle?: ReactNode;
};

type FilterSheetProps = {
  filter: ListFilter;
  isOpen: boolean;
  listPath: (query: URLSearchParams) => string;
  onOpenChange: (isOpen: boolean) => void;
  places: ReadonlyArray<KnownPlace>;
  ranges: ListRanges;
};

type LotSortProps = { filter: ListFilter; listPath: (query: URLSearchParams) => string };

type QuickFiltersProps = { filter: ListFilter; onChange: (filter: ListFilter) => void };
