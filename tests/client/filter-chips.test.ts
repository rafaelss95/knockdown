import { expect, test } from 'vitest';
import { rangeText } from '#source/client/copy';
import { filterChips } from '#source/client/filter-chips';
import { lotSourceLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  bathroomCountText,
  bedroomCountText,
  floorWithElevatorText,
  lotCountText,
  parkingCountText,
} from '#source/client/texts/sentences';
import { emptyListFilter } from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { LotSource, PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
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
    'Vale a pena',
    'Prejuízo',
    expect.any(String),
    'Apartamento',
    expect.any(String),
    'Estado: Tocantins',
    `${screenCopy.address.city}: ${sampleCity}`,
    `${screenCopy.address.city}: ${otherCity}`,
    `${screenCopy.address.neighborhood}: ${otherNeighborhood}`,
    'Leilão em até 7 dias',
    expect.stringMatching(/^Preço: até R\$\s300\.000$/u),
    'Área: a partir de 50,00 m²',
    'Desconto: a partir de 30,00%',
    'Quartos: 2 ou mais',
    'Banheiros: 2 ou mais',
    'Vagas de garagem: 1 ou mais',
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

test('words counts, ranges, floors, and sources', () => {
  expect(rangeText('A', 'B')).toBe('A a B');
  expect(lotCountText(1)).toBe('1 lote');
  expect(lotCountText(MANY)).toBe('2 lotes');
  expect(bedroomCountText(1)).toBe('1 quarto');
  expect(bathroomCountText(MANY)).toBe('2 banheiros');
  expect(parkingCountText(1)).toBe('1 vaga');
  expect(parkingCountText(MANY)).toBe('2 vagas');
  expect(floorWithElevatorText(FLOOR_NUMBER, null)).toBe('3º andar');
  expect(floorWithElevatorText(FLOOR_NUMBER, true)).toBe('3º andar · com elevador');
  expect(floorWithElevatorText(0, false)).toBe('Térreo · sem elevador');
  expect(lotSourceLabel(LotSource.CAIXA)).toBe('CAIXA');
  expect(lotSourceLabel(LotSource.MANUAL)).toBe('Lote incluído à mão');
});
