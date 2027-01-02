import type { ListFilter } from '#source/contract/shared';
import { copy, rangeText } from '#source/client/copy';
import { formatArea, formatPercent, formatWholeMoney } from '#source/client/format';
import { funnelColumnLabel, verdictLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  atLeastText,
  auctionWithinText,
  floorText,
  lotStatusesText,
  stateNameOf,
} from '#source/client/texts/sentences';
import { LotStatus } from '#source/domain/lot-status';

export function filterChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  const chips: FilterChip[] = [];
  for (const verdict of filter.verdicts) {
    chips.push({
      label: verdictLabel(verdict),
      remaining: { ...filter, verdicts: filter.verdicts.filter((one) => one !== verdict) },
    });
  }
  for (const column of filter.columns) {
    chips.push({
      label: funnelColumnLabel(column),
      remaining: { ...filter, columns: filter.columns.filter((one) => one !== column) },
    });
  }
  for (const kind of filter.kinds) {
    chips.push({
      label: propertyKindLabel(kind),
      remaining: { ...filter, kinds: filter.kinds.filter((one) => one !== kind) },
    });
  }
  for (const saleType of filter.saleTypes) {
    chips.push({
      label: saleTypeLabel(saleType),
      remaining: { ...filter, saleTypes: filter.saleTypes.filter((one) => one !== saleType) },
    });
  }
  chips.push(
    ...[statusChips(filter), textChips(filter), rangeChips(filter), switchChips(filter)].flat(),
  );
  return chips;
}

function statusChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  if (!filter.statuses.includes(LotStatus.ARCHIVED)) {
    return [];
  }
  return [
    {
      label: `${copy.common.status}: ${lotStatusesText(filter.statuses)}`,
      remaining: { ...filter, statuses: [LotStatus.ACTIVE] },
    },
  ];
}

function textChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  const chips: FilterChip[] = [];
  if (filter.state.length > 0) {
    chips.push({
      label: `${screenCopy.address.state}: ${stateNameOf(filter.state)}`,
      remaining: { ...filter, state: '' },
    });
  }
  for (const city of filter.cities) {
    chips.push({
      label: `${screenCopy.address.city}: ${city}`,
      remaining: { ...filter, cities: filter.cities.filter((one) => one !== city) },
    });
  }
  for (const neighborhood of filter.neighborhoods) {
    chips.push({
      label: `${screenCopy.address.neighborhood}: ${neighborhood}`,
      remaining: {
        ...filter,
        neighborhoods: filter.neighborhoods.filter((one) => one !== neighborhood),
      },
    });
  }
  if (filter.auctionDayCount != null) {
    chips.push({
      label: auctionWithinText(filter.auctionDayCount),
      remaining: { ...filter, auctionDayCount: null },
    });
  }
  return chips;
}

function rangeChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  const chips: FilterChip[] = [];
  if (filter.minimumPriceInCents != null || filter.maximumPriceInCents != null) {
    chips.push({
      label: `${screenCopy.filter.price}: ${rangeText(formatted(filter.minimumPriceInCents, formatWholeMoney), formatted(filter.maximumPriceInCents, formatWholeMoney))}`,
      remaining: { ...filter, maximumPriceInCents: null, minimumPriceInCents: null },
    });
  }
  if (
    filter.minimumAreaInSquareDecimeters != null ||
    filter.maximumAreaInSquareDecimeters != null
  ) {
    chips.push({
      label: `${screenCopy.filter.area}: ${rangeText(formatted(filter.minimumAreaInSquareDecimeters, formatArea), formatted(filter.maximumAreaInSquareDecimeters, formatArea))}`,
      remaining: {
        ...filter,
        maximumAreaInSquareDecimeters: null,
        minimumAreaInSquareDecimeters: null,
      },
    });
  }
  if (filter.minimumDiscountInBasisPoints != null) {
    chips.push({
      label: `${screenCopy.verdict.discount}: ${rangeText(formatPercent(filter.minimumDiscountInBasisPoints), null)}`,
      remaining: { ...filter, minimumDiscountInBasisPoints: null },
    });
  }
  return [chips, countChips(filter)].flat();
}

function countChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  const chips: FilterChip[] = [];
  if (filter.minimumBedroomCount != null) {
    chips.push({
      label: `${screenCopy.filter.bedrooms}: ${atLeastText(filter.minimumBedroomCount)}`,
      remaining: { ...filter, minimumBedroomCount: null },
    });
  }
  if (filter.minimumBathroomCount != null) {
    chips.push({
      label: `${screenCopy.filter.bathrooms}: ${atLeastText(filter.minimumBathroomCount)}`,
      remaining: { ...filter, minimumBathroomCount: null },
    });
  }
  if (filter.minimumParkingSpaceCount != null) {
    chips.push({
      label: `${screenCopy.property.garage}: ${atLeastText(filter.minimumParkingSpaceCount)}`,
      remaining: { ...filter, minimumParkingSpaceCount: null },
    });
  }
  if (filter.floorNumber != null) {
    chips.push({
      label: floorText(filter.floorNumber),
      remaining: { ...filter, floorNumber: null },
    });
  }
  return chips;
}

function switchChips(filter: ListFilter): ReadonlyArray<FilterChip> {
  const chips: FilterChip[] = [];
  if (filter.hasElevator) {
    chips.push({
      label: screenCopy.filter.elevatorChip,
      remaining: { ...filter, hasElevator: false },
    });
  }
  if (filter.isAwaitingMyVote) {
    chips.push({
      label: screenCopy.filter.awaitingMyVoteChip,
      remaining: { ...filter, isAwaitingMyVote: false },
    });
  }
  if (filter.isUnknownKept) {
    chips.push({
      label: screenCopy.filter.unknownKeptChip,
      remaining: { ...filter, isUnknownKept: false },
    });
  }
  return chips;
}

function formatted(value: number | null, format: (value: number) => string): string | null {
  return value == null ? null : format(value);
}

export type FilterChip = { label: string; remaining: ListFilter };
