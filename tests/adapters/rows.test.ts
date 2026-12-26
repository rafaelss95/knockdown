import { expect, test } from 'vitest';
import {
  booleanColumn,
  enumArray,
  enumMember,
  integerColumn,
  nullableEnumColumn,
  nullableIntegerColumn,
  nullableTextColumn,
  parseObject,
  parseTextArray,
  textArray,
  textColumn,
} from '#source/adapters/database/rows';
import { EvidenceClass } from '#source/domain/evidence';

const row = {
  count: 3,
  flag: 1,
  fraction: 1.5,
  items: ['confirmed', 'missing'],
  mixed: ['text', 1],
  name: 'knockdown',
  nothing: null,
};

test('reads typed columns and refuses the wrong type', () => {
  expect({
    count: integerColumn(row, 'count'),
    flag: booleanColumn(row, 'flag'),
    missingInteger: nullableIntegerColumn(row, 'nothing'),
    missingText: nullableTextColumn(row, 'nothing'),
    name: textColumn(row, 'name'),
  }).toStrictEqual({
    count: 3,
    flag: true,
    missingInteger: null,
    missingText: null,
    name: 'knockdown',
  });
  expect(() => textColumn(row, 'count')).toThrow(TypeError);
  expect(() => integerColumn(row, 'fraction')).toThrow(TypeError);
  expect(() => integerColumn(row, 'name')).toThrow(TypeError);
});

test('reads enums and lists and refuses unknown values', () => {
  const members = Object.values(EvidenceClass);
  expect(enumArray(members, row, 'items')).toStrictEqual([
    EvidenceClass.CONFIRMED,
    EvidenceClass.MISSING,
  ]);
  expect(nullableEnumColumn(members, row, 'nothing')).toBeNull();
  expect(() => enumMember(members, 'unknown')).toThrow(TypeError);
  expect(() => textArray(row, 'name')).toThrow(TypeError);
  expect(() => textArray(row, 'mixed')).toThrow(TypeError);
  expect(parseTextArray('["a","b"]')).toStrictEqual(['a', 'b']);
});

test('parses only JSON objects', () => {
  expect(parseObject('{"area":1}')).toStrictEqual({ area: 1 });
  expect(() => parseObject('[]')).toThrow(TypeError);
  expect(() => parseObject('null')).toThrow(TypeError);
});
