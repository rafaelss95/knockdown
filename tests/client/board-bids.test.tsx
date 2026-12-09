import { cleanup, screen, within } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";
import { apiClient } from "#tests/support/api-client.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";

const FIRST_EMAIL = "first@example.test";
const COLUMN_COUNT = 7;
const HIGH_BID_IN_CENTS = 12_000_000;

test("shows every column of the board with the lot in its own", async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/app/groups/${opportunity.groupId}/board`);
  const card = await screen.findByRole("link", { name: /Rua Exemplo/u });
  expect(card).toHaveAttribute("href", `/app/opportunities/${opportunity.id}`);
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(COLUMN_COUNT);
  const column = card.closest("section") ?? document.body;
  expect(within(column).getByRole("heading", { level: 2 })).toHaveTextContent("Descoberto");
  expect(column.querySelector("svg.ruler-small")).not.toBeNull();
  expect(screen.getByRole("link", { name: "Quadro" })).toHaveAttribute(
    "href",
    `/app/groups/${opportunity.groupId}/board`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("lists no bid at first and then the bids of the group with my share", async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/app/groups/${opportunity.groupId}/bids`);
  await expect(screen.findByText("Nenhum lance registrado ainda.")).resolves.toBeVisible();
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/bids`, {
    amountInCents: HIGH_BID_IN_CENTS,
    isConfirmed: true,
    status: "placed",
    terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
  });
  cleanup();
  openApplication(`/app/groups/${opportunity.groupId}/bids`);
  const link = await screen.findByRole("link", { name: /Rua Exemplo/u });
  const row = link.closest("tr");
  expect(row).toHaveTextContent("R$ 120.000,00");
  expect(row).toHaveTextContent("Dado");
  expect(row).toHaveTextContent("Este lance está acima do teto do grupo.");
  expect(document.title).toBe("Meus lances · Knockdown");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
