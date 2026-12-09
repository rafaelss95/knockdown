import { fireEvent, screen } from "@solidjs/testing-library";
import { expect, test, vi } from "vitest";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";

test("shows the failure and tries the call again when the person asks", async () => {
  const worker = serveLocalWorker();
  const working = fetch;
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("offline");
  });
  openApplication("/app/groups");
  await expect(screen.findByRole("alert")).resolves.toHaveTextContent("Este pedido não terminou");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  vi.stubGlobal("fetch", working);
  fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(worker.requests).toEqual(["GET /api/groups"]);
});
