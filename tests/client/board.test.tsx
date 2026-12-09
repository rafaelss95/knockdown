import { fireEvent, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";
import { referenceDeal } from "#tests/support/deal-setup.ts";

const FIRST_EMAIL = "first@example.test";
const FAR_IN_PIXELS = 120;
const NEAR_IN_PIXELS = 2;

test("drags a card forward to the column under the pointer", async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/board`);
  const handle = await screen.findByRole("button", { name: /^Mover .*Rua Exemplo/u });
  pointAt("in-analysis");
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: FAR_IN_PIXELS, clientY: 0 });
  await expect(screen.findByText("Soltar aqui")).resolves.toBeVisible();
  expect(columnNamed("Em análise")).toHaveAttribute("data-drop-target", "true");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.pointerUp(window);
  fireEvent.click(handle);
  await waitFor(() => {
    expect(
      within(columnNamed("Descoberto")).queryByRole("link", { name: /Rua Exemplo/u }),
    ).toBeNull();
  });
  await expect(
    screen.findByText("Apartamento · Rua Exemplo, 100, Apto 201 foi para Em análise."),
  ).resolves.toBeDefined();
  expect(screen.queryByText("Soltar aqui")).toBeNull();
  expect(screen.queryByLabelText("Mover para")).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("asks why before a card is dropped on the discarded column", async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/board`);
  const handle = await screen.findByRole("button", { name: /^Mover .*Rua Exemplo/u });
  pointAt("discarded");
  fireEvent.pointerDown(handle, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(window, { clientX: NEAR_IN_PIXELS, clientY: 0 });
  expect(screen.queryByText("Soltar aqui")).toBeNull();
  fireEvent.pointerMove(window, { clientX: FAR_IN_PIXELS, clientY: 0 });
  fireEvent.pointerUp(window);
  const reason = await screen.findByLabelText("Por que mover para Descartado?");
  expect(
    within(columnNamed("Descoberto")).getByRole("link", { name: /Rua Exemplo/u }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Mover" }));
  await expect(
    screen.findByText("Diga por que o card volta ou sai do quadro."),
  ).resolves.toBeVisible();
  fireEvent.input(reason, { target: { value: "Ocupado por terceiros" } });
  fireEvent.click(screen.getByRole("button", { name: "Mover" }));
  await waitFor(() => {
    expect(
      within(columnNamed("Descartado")).getByRole("link", { name: /Rua Exemplo/u }),
    ).toBeVisible();
  });
  expect(screen.queryByLabelText("Por que mover para Descartado?")).toBeNull();
});

test("moves a card without dragging and puts it back when the move fails", async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/board`);
  const handle = await screen.findByRole("button", { name: /^Mover .*Rua Exemplo/u });
  fireEvent.click(handle);
  flush();
  expect(handle).toHaveAttribute("aria-expanded", "true");
  const destination = screen.getByLabelText("Mover para");
  expect(within(destination).queryByRole("option", { name: "Descoberto" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  flush();
  expect(screen.queryByLabelText("Mover para")).toBeNull();
  fireEvent.click(handle);
  flush();
  fireEvent.change(screen.getByLabelText("Mover para"), { target: { value: "discarded" } });
  fireEvent.click(screen.getByRole("button", { name: "Mover" }));
  await screen.findByLabelText("Por que mover para Descartado?");
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  flush();
  expect(screen.queryByLabelText("Por que mover para Descartado?")).toBeNull();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("offline");
    }),
  );
  fireEvent.click(handle);
  flush();
  fireEvent.change(screen.getByLabelText("Mover para"), { target: { value: "in-analysis" } });
  fireEvent.click(screen.getByRole("button", { name: "Mover" }));
  await waitFor(() => {
    expect(
      within(columnNamed("Descoberto")).getByRole("link", { name: /Rua Exemplo/u }),
    ).toBeVisible();
  });
  await expect(screen.findByRole("alert")).resolves.toBeVisible();
});

function columnNamed(name: string): HTMLElement {
  const heading = screen.getByRole("heading", { level: 2, name });
  return heading.closest("section") ?? document.body;
}

function pointAt(column: string): void {
  Object.defineProperty(document, "elementsFromPoint", {
    configurable: true,
    value: () => {
      const card = document.querySelector("[data-card]");
      const section = document.querySelector(`[data-column="${column}"]`);
      return [card, section].filter((element) => element != null);
    },
  });
}
