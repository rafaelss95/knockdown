import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { CaixaList } from '#source/adapters/caixa/caixa-list';
import type { Lot } from '#source/domain/lot';
import { kindFromDescription, saleTypeFromText } from '#source/adapters/caixa/caixa-format';
import { brazilianAmount, readCaixaRows } from '#source/adapters/caixa/caixa-list';
import { caixaHeadings } from '#source/client/texts/content';
import { decodeListFile, ListProblem, RowProblem } from '#source/contract/list-import';
import { SaleType } from '#source/domain/diligence';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { LotSource, PropertyKind } from '#source/domain/lot';
import { repositoryRoot } from '#tests/repository-root';
import { required } from '#tests/support/required';

const HEAD_LINE_COUNT = 20;
const PART_LINE_COUNT = 2;
const LARGE_DIGIT_COUNT = 400;
const LATER_LINE_NUMBER = 40;
const HOUSE_AREA_IN_SQUARE_DECIMETERS = 12_000;

function fixture(): string {
  const listPath = join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-to.csv');
  return decodeListFile(readFileSync(listPath));
}

function readCaixaList(text: string): CaixaList {
  const lines = text.split(/\r?\n/u);
  return readCaixaRows(lines, lines, 1);
}

test('reads every lot of the state list and rejects lines without an identifier', () => {
  const list = fixture();
  const result = readCaixaList(list);
  expect(result.problem).toBeNull();
  expect(result.rejectedRows).toStrictEqual([
    { lineNumber: 8, problem: RowProblem.MISSING_IDENTIFIER },
  ]);
  expect(result.lots.map((lot) => [lot.sourceIdentifier, lot.kind, lot.saleType])).toStrictEqual([
    ['1000000000001', PropertyKind.APARTMENT, SaleType.DIRECT_SALE],
    ['1000000000002', PropertyKind.HOUSE, SaleType.EXTRAJUDICIAL],
    ['2000000000003', PropertyKind.COMMERCIAL, SaleType.OPEN_BIDDING],
    ['2000000000004', PropertyKind.LAND, SaleType.DIRECT_SALE],
  ]);
  const [apartment, house, shop, land] = result.lots;
  expect(apartment).toMatchObject({
    appraisalValueInCents: 13_093_000,
    bedroomCount: 2,
    city: 'CIDADE EXEMPLO',
    discountInBasisPoints: 4000,
    parkingSpaceCount: 1,
    priceInCents: 7_855_678,
    privateAreaInSquareDecimeters: 4425,
    source: LotSource.CAIXA,
    state: 'TO',
    totalAreaInSquareDecimeters: null,
  });
  expect(house).toMatchObject({ discountInBasisPoints: 3667, totalAreaInSquareDecimeters: 12_000 });
  expect(shop).toMatchObject({ priceInCents: 120_000_000 });
  expect(land).toMatchObject({ bedroomCount: null, city: null, priceInCents: null });
});

test('reads a list saved as UTF-8 as well', () => {
  const utf8 = new TextEncoder().encode(fixture());
  expect(readCaixaList(decodeListFile(utf8)).lots).toHaveLength(
    readCaixaList(fixture()).lots.length,
  );
});

test('reads the list in parts with the same lots and line numbers as the whole file', () => {
  const lines = fixture().split(/\r?\n/u);
  const headLines = lines.slice(0, HEAD_LINE_COUNT);
  const parts: CaixaList[] = [];
  for (let start = 0; start < lines.length; start += PART_LINE_COUNT) {
    parts.push(readCaixaRows(headLines, lines.slice(start, start + PART_LINE_COUNT), start + 1));
  }
  expect(parts.every((part) => part.problem == null)).toBe(true);
  expect({
    lots: parts.flatMap((part) => part.lots),
    problem: null,
    rejectedRows: parts.flatMap((part) => part.rejectedRows),
  }).toStrictEqual(readCaixaList(fixture()));
});

test('numbers the rows of a later part from its first line', () => {
  const headLines = [caixaHeadings.join(';')];
  const result = readCaixaRows(headLines, [';TO;CIDADE EXEMPLO;;;;;;;;'], LATER_LINE_NUMBER);
  expect(result.rejectedRows).toStrictEqual([
    { lineNumber: LATER_LINE_NUMBER, problem: RowProblem.MISSING_IDENTIFIER },
  ]);
});

test('rejects a part whose head has no CAIXA header', () =>
  expect(readCaixaRows(['name;value'], ['first;1'], LATER_LINE_NUMBER)).toStrictEqual({
    lots: [],
    problem: ListProblem.MISSING_HEADER,
    rejectedRows: [],
  }));

test('rejects a row whose state is not two letters and says why', () => {
  const result = readCaixaList(
    `${caixaHeadings.join(';')}\n123;Tocantins;CIDADE EXEMPLO;;;;;;;;\n`,
  );
  expect(result.lots).toStrictEqual([]);
  expect(result.rejectedRows).toStrictEqual([{ lineNumber: 2, problem: RowProblem.INVALID_STATE }]);
});

test('reads Brazilian amounts', () =>
  expect({
    large: brazilianAmount('1.234.567,89'),
    plain: brazilianAmount('1234,50'),
    wrong: brazilianAmount('12.34'),
  }).toStrictEqual({ large: 123_456_789, plain: 123_450, wrong: null }));

test('leaves out the numbers that are too large to hold and keeps the row', () => {
  const digits = '9'.repeat(LARGE_DIGIT_COUNT);
  const description = `Apartamento, ${digits}.00 de área total, ${digits} vaga(s) de garagem.`;
  const row = `1000000000001;TO;;;;${digits},00;99999999999999999,00;;${description};;`;
  expect(readCaixaList(`${caixaHeadings.join(';')}\n${row}\n`)).toMatchObject({
    lots: [
      {
        appraisalValueInCents: null,
        parkingSpaceCount: null,
        priceInCents: null,
        totalAreaInSquareDecimeters: null,
      },
    ],
    rejectedRows: [],
  });
});

test('reads rural lots and parking spaces and leaves the rest unidentified', () =>
  expect({
    box: kindFromDescription('box, 12.00 de area privativa'),
    farm: kindFromDescription('fazenda, 10.00 de area total'),
    garage: kindFromDescription('vaga de garagem, 12.00 de area privativa'),
    hotel: kindFromDescription('hotel, 900.00 de area total'),
    rural: kindFromDescription('imovel rural, 5.00 de area do terreno'),
    saleType: saleTypeFromText('permuta'),
    smallFarm: kindFromDescription('chacara, 1000.00 de area do terreno'),
  }).toStrictEqual({
    box: PropertyKind.PARKING_SPACE,
    farm: PropertyKind.RURAL,
    garage: PropertyKind.PARKING_SPACE,
    hotel: PropertyKind.UNIDENTIFIED,
    rural: PropertyKind.RURAL,
    saleType: null,
    smallFarm: PropertyKind.RURAL,
  }));

test('reads the land area of a plot when it has no built area', () => {
  const plot = fixture().replace(
    ';Terreno;',
    ';Gleba, 0.00 de área total, 0.00 de área privativa, 250.00 de área do terreno.;',
  );
  const land = readCaixaList(plot).lots.find((lot) => lot.sourceIdentifier === '2000000000004');
  expect(land).toMatchObject({
    kind: PropertyKind.LAND,
    privateAreaInSquareDecimeters: null,
    totalAreaInSquareDecimeters: 25_000,
  });
  const house = readCaixaList(plot).lots.find((lot) => lot.sourceIdentifier === '1000000000002');
  expect(house?.totalAreaInSquareDecimeters).toBe(HOUSE_AREA_IN_SQUARE_DECIMETERS);
});

test('reads the floor of an apartment from its address and the bathrooms when counted', () => {
  const apartmentWith = (address: string, rooms: string): Lot | null =>
    required(
      readCaixaList(
        fixture().replace('RUA EXEMPLO, N. 100, APTO 201', address).replace('2 qto(s),', rooms),
      ).lots.find((lot) => lot.sourceIdentifier === '1000000000001'),
    );
  expect(apartmentWith('RUA A, N. 1, APTO 201', '2 qto(s),')).toMatchObject({
    bathroomCount: null,
    floorNumber: 2,
    hasElevator: null,
  });
  expect(apartmentWith('RUA A, N. 1, Apto 1203, BL 2', '2 qto(s), 2 WC,')).toMatchObject({
    bathroomCount: 2,
    floorNumber: 12,
  });
  expect(apartmentWith('RUA A, N. 1, Apto 02, BLOCO 3', '2 qto(s),')?.floorNumber).toBe(0);
  expect(apartmentWith('RUA A, N. 1, Apto 4, TÉRREO', '2 qto(s),')?.floorNumber).toBe(0);
  expect(apartmentWith('RUA A, N. 1, Apto 4', '2 qto(s),')?.floorNumber).toBeNull();
  const house = readCaixaList(fixture()).lots.find(
    (lot) => lot.sourceIdentifier === '1000000000002',
  );
  expect(house?.floorNumber).toBeNull();
});

test('cuts the texts of a lot to the limits of their kinds', () => {
  const headLines = [caixaHeadings.join(';')];
  const longLine = 'x'.repeat(textLimits[TextKind.LINE].maximumLength + 1);
  const longDescription = 'y'.repeat(textLimits[TextKind.DESCRIPTION].maximumLength + 1);
  const row = [
    '1000000000009',
    'TO',
    longLine,
    longLine,
    longLine,
    '100.000,00',
    '200.000,00',
    '50,00',
    longDescription,
    'Venda Direta Online',
    `https://example.test/${'z'.repeat(textLimits[TextKind.LINK].maximumLength)}`,
  ].join(';');
  const [lot] = readCaixaRows(headLines, [row], LATER_LINE_NUMBER).lots;
  expect(lot?.address).toHaveLength(textLimits[TextKind.LINE].maximumLength);
  expect(lot?.city).toHaveLength(textLimits[TextKind.LINE].maximumLength);
  expect(lot?.neighborhood).toHaveLength(textLimits[TextKind.LINE].maximumLength);
  expect(lot?.description).toHaveLength(textLimits[TextKind.DESCRIPTION].maximumLength);
  expect(lot?.link).toHaveLength(textLimits[TextKind.LINK].maximumLength);
});
