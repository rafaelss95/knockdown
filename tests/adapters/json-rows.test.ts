import { expect, test } from "vitest";
import { jsonChunks, jsonFields } from "#source/adapters/database/json-rows.ts";

const TWO_ROWS_BYTE_COUNT = 26;
const TWO_ACCENTED_ROWS_CHARACTER_COUNT = 27;

test("splits rows into JSON arrays under the byte limit and keeps their order", () => {
  const rows = [{ name: "a" }, { name: "b" }, { name: "c" }];
  expect(jsonChunks(rows, TWO_ROWS_BYTE_COUNT)).toEqual([
    '[{"name":"a"},{"name":"b"}]',
    '[{"name":"c"}]',
  ]);
  expect(jsonChunks(rows)).toEqual(['[{"name":"a"},{"name":"b"},{"name":"c"}]']);
  expect(jsonChunks([])).toEqual([]);
});

test("keeps a row larger than the limit in a chunk of its own", () => {
  expect(jsonChunks([{ name: "long" }, { name: "a" }], 1)).toEqual([
    '[{"name":"long"}]',
    '[{"name":"a"}]',
  ]);
});

test("measures the limit in UTF-8 bytes, not in characters", () => {
  const rows = [{ city: "ã" }, { city: "ã" }];
  expect(jsonChunks(rows, TWO_ACCENTED_ROWS_CHARACTER_COUNT)).toEqual([
    '[{"city":"ã"}]',
    '[{"city":"ã"}]',
  ]);
});

test("reads each named field of a JSON row", () => {
  expect(jsonFields(["id", "groupId"])).toBe(
    "json_extract(value, '$.id'), json_extract(value, '$.groupId')",
  );
});
