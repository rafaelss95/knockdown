import { expect, test } from 'vitest';
import { rangeText } from '#source/client/copy';
import { filterChips } from '#source/client/filter-chips';
import { formatArea, formatPercent, formatWholeMoney } from '#source/client/format';
import { verdictLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  atLeastText,
  auctionWithinText,
  lotCountText,
  stateNameOf,
} from '#source/client/texts/sentences';
import { emptyListFilter } from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { OTHER_CITY, OTHER_NEIGHBORHOOD, SAMPLE_CITY } from '#tests/support/fake';

const AUCTION_DAY_COUNT = 7;
const MINIMUM_AREA = 5000;
const MAXIMUM_PRICE = 30_000_000;
const MINIMUM_DISCOUNT = 3000;
const ROOM_COUNT = 2;
const MANY = 2;
const filter = {
  ...emptyListFilter(),
  auctionDayCount: AUCTION_DAY_COUNT,
  cities: [SAMPLE_CITY, OTHER_CITY],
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
  neighborhoods: [OTHER_NEIGHBORHOOD],
  saleTypes: [SaleType.JUDICIAL],
  state: 'TO',
  verdicts: [Verdict.WORTHWHILE, Verdict.LOSS],
};

test('turns every active filter into a chip that removes only itself', () => {
  const chips = filterChips(filter);
  expect(chips.map((chip) => chip.label)).toStrictEqual([
    verdictLabel(Verdict.WORTHWHILE),
    verdictLabel(Verdict.LOSS),
    expect.any(String),
    propertyKindLabel(PropertyKind.APARTMENT),
    expect.any(String),
    `${screenCopy.address.state}: ${stateNameOf('TO')}`,
    `${screenCopy.address.city}: ${SAMPLE_CITY}`,
    `${screenCopy.address.city}: ${OTHER_CITY}`,
    `${screenCopy.address.neighborhood}: ${OTHER_NEIGHBORHOOD}`,
    auctionWithinText(AUCTION_DAY_COUNT),
    `${screenCopy.filter.price}: ${rangeText(null, formatWholeMoney(MAXIMUM_PRICE))}`,
    `${screenCopy.filter.area}: ${rangeText(formatArea(MINIMUM_AREA), null)}`,
    `${screenCopy.verdict.discount}: ${rangeText(formatPercent(MINIMUM_DISCOUNT), null)}`,
    `${screenCopy.filter.bedrooms}: ${atLeastText(ROOM_COUNT)}`,
    `${screenCopy.filter.bathrooms}: ${atLeastText(ROOM_COUNT)}`,
    `${screenCopy.property.garage}: ${atLeastText(1)}`,
    screenCopy.property.groundFloor,
    screenCopy.filter.elevatorChip,
    screenCopy.filter.awaitingMyVoteChip,
    screenCopy.filter.unknownKeptChip,
  ]);
  const [verdictChip] = chips;
  const cityChip = chips.find((chip) => chip.label.includes(SAMPLE_CITY));
  expect(verdictChip?.remaining.verdicts).toStrictEqual([Verdict.LOSS]);
  expect(cityChip?.remaining.cities).toStrictEqual([OTHER_CITY]);
  expect(chips.at(-1)?.remaining).toStrictEqual({ ...filter, isUnknownKept: false });
  expect(filterChips(emptyListFilter())).toStrictEqual([]);
});

test('words the singular apart from the plural', () => {
  expect(lotCountText(1)).toMatch(/^1 /u);
  expect(lotCountText(MANY)).toMatch(/^2 /u);
  expect(lotCountText(MANY).slice(1)).not.toBe(lotCountText(1).slice(1));
});
