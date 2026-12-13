import { expect, test } from 'vitest';
import { rangeText } from '#source/client/copy';
import { filterChips } from '#source/client/filter-chips';
import { formatArea, formatPercent, formatWholeMoney } from '#source/client/format';
import { lotSourceLabel, verdictLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  auctionWithinText,
  bathroomCountText,
  bedroomCountText,
  countAtLeastText,
  floorText,
  floorWithElevatorText,
  lotCountText,
  parkingCountText,
  stateNameOf,
} from '#source/client/texts/sentences';
import { emptyListFilter } from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { LotSource, PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { startingWith } from '#tests/client/controls';
import { otherCity, otherNeighborhood, sampleCity } from '#tests/support/fake';

const AUCTION_DAY_COUNT = 7;
const MINIMUM_AREA = 5000;
const MAXIMUM_PRICE = 30_000_000;
const MINIMUM_DISCOUNT = 3000;
const ROOM_COUNT = 2;
const FLOOR_NUMBER = 3;
const MANY = 2;

test('turns every active filter into a chip that removes only itself', () => {
  const filter = {
    ...emptyListFilter(),
    auctionDayCount: AUCTION_DAY_COUNT,
    cities: [sampleCity, otherCity],
    columns: [FunnelColumn.DISCOVERED],
    floorNumber: 0,
    hasElevator: true,
    isAwaitingMyVote: true,
    isUnknownKept: true,
    kinds: [PropertyKind.APARTMENT],
    maximumPriceInCents: MAXIMUM_PRICE,
    minimumAreaInSquareDecimeters: MINIMUM_AREA,
    minimumBathroomCount: ROOM_COUNT,
    minimumBedroomCount: ROOM_COUNT,
    minimumDiscountInBasisPoints: MINIMUM_DISCOUNT,
    minimumParkingSpaceCount: 1,
    neighborhoods: [otherNeighborhood],
    saleTypes: [SaleType.JUDICIAL],
    state: 'TO',
    verdicts: [Verdict.WORTHWHILE, Verdict.LOSS],
  };
  const chips = filterChips(filter);
  expect(chips.map((chip) => chip.label)).toEqual([
    verdictLabel(Verdict.WORTHWHILE),
    verdictLabel(Verdict.LOSS),
    expect.any(String),
    propertyKindLabel(PropertyKind.APARTMENT),
    expect.any(String),
    `${screenCopy.address.state}: ${stateNameOf('TO')}`,
    `${screenCopy.address.city}: ${sampleCity}`,
    `${screenCopy.address.city}: ${otherCity}`,
    `${screenCopy.address.neighborhood}: ${otherNeighborhood}`,
    auctionWithinText(AUCTION_DAY_COUNT),
    `${screenCopy.filter.price}: ${rangeText(null, formatWholeMoney(MAXIMUM_PRICE))}`,
    `${screenCopy.filter.area}: ${rangeText(formatArea(MINIMUM_AREA), null)}`,
    `${screenCopy.verdict.discount}: ${rangeText(formatPercent(MINIMUM_DISCOUNT), null)}`,
    `${screenCopy.filter.bedrooms}: ${countAtLeastText(ROOM_COUNT)}`,
    `${screenCopy.filter.bathrooms}: ${countAtLeastText(ROOM_COUNT)}`,
    `${screenCopy.property.garage}: ${countAtLeastText(1)}`,
    screenCopy.property.groundFloor,
    screenCopy.filter.elevatorChip,
    screenCopy.filter.awaitingMyVoteChip,
    screenCopy.filter.unknownKeptChip,
  ]);
  expect(chips[0]?.remaining.verdicts).toEqual([Verdict.LOSS]);
  expect(chips[6]?.remaining.cities).toEqual([otherCity]);
  expect(chips.at(-1)?.remaining).toEqual({ ...filter, isUnknownKept: false });
  expect(filterChips(emptyListFilter())).toEqual([]);
});

test('words the singular apart from the plural', () => {
  for (const countText of [bathroomCountText, bedroomCountText, lotCountText, parkingCountText]) {
    expect(countText(1)).toMatch(/^1 /u);
    expect(countText(MANY)).toMatch(/^2 /u);
    expect(countText(MANY).slice(1)).not.toBe(countText(1).slice(1));
  }
});

test('adds the elevator to the floor only when it is known', () => {
  expect(floorWithElevatorText(FLOOR_NUMBER, null)).toBe(floorText(FLOOR_NUMBER));
  expect(floorWithElevatorText(FLOOR_NUMBER, true)).toMatch(
    startingWith(`${floorText(FLOOR_NUMBER)} · `),
  );
  expect(floorWithElevatorText(0, false)).toMatch(
    startingWith(`${screenCopy.property.groundFloor} · `),
  );
  expect(floorWithElevatorText(FLOOR_NUMBER, true)).not.toBe(
    floorWithElevatorText(FLOOR_NUMBER, false),
  );
  expect(lotSourceLabel(LotSource.CAIXA)).not.toBe(lotSourceLabel(LotSource.MANUAL));
});
