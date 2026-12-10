import { expect, test, vi } from "vitest";
import type { ImportFinishRequest, ImportPartRequest } from "#source/contract/api.ts";
import {
  createGroup,
  finishListImport,
  loadGroupLots,
  sendListPart,
  settleBoard,
} from "#source/client/api/groups.ts";

const GROUP_ID = "group-1";
const FIRST_LINE = 1;
const PART: ImportPartRequest = {
  firstLineNumber: FIRST_LINE,
  head: ["id"],
  lines: ["1"],
  origin: "file",
};
const FINISH: ImportFinishRequest = {
  changed: 0,
  created: 0,
  listedIdentifiers: [],
  origin: "file",
  rejectedRows: [],
  skipped: 0,
  states: [],
  unchanged: 0,
};

test("writes a group, a list and a settlement", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ group: { id: GROUP_ID }, items: [] })),
  );
  await expect(createGroup({ name: "Casa" })).resolves.toMatchObject({ group: { id: GROUP_ID } });
  await expect(loadGroupLots(GROUP_ID, new URLSearchParams())).resolves.toMatchObject({
    items: [],
  });
  await expect(
    loadGroupLots(GROUP_ID, new URLSearchParams("district=jardins")),
  ).resolves.toMatchObject({ items: [] });
  await expect(sendListPart(GROUP_ID, PART)).resolves.toMatchObject({ group: { id: GROUP_ID } });
  await expect(finishListImport(GROUP_ID, FINISH)).resolves.toMatchObject({
    group: { id: GROUP_ID },
  });
  await expect(settleBoard(GROUP_ID)).resolves.toBe(true);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: ["failed"] }, { status: 422 })),
  );
  await expect(settleBoard(GROUP_ID)).resolves.toBe(false);
});
