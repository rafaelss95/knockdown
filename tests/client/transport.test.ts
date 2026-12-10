import { expect, test, vi } from "vitest";
import { getJson } from "#source/client/api/transport.ts";
import { ApiProblem } from "#source/contract/api.ts";

test("turns a bad response and a network miss into problems", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("nope", { status: 500 })),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({ problems: [ApiProblem.FAILED] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: "no" }, { status: 500 })),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({ problems: [ApiProblem.FAILED] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: [] }, { status: 500 })),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({ problems: [ApiProblem.FAILED] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ nope: true }, { status: 422 })),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({ problems: [ApiProblem.FAILED] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("down");
    }),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({ problems: [ApiProblem.FAILED] });
});

test("skips a fresh sign-in reload and ignores blocked storage", async () => {
  window.sessionStorage.setItem("signInReloadAt", String(Date.now()));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 401 })),
  );
  await expect(getJson("/api/groups")).rejects.toMatchObject({
    problems: [ApiProblem.SIGNED_OUT],
  });
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  await expect(getJson("/api/groups")).rejects.toMatchObject({
    problems: [ApiProblem.SIGNED_OUT],
  });
  vi.restoreAllMocks();
});
