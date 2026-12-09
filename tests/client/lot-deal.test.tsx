import { fireEvent, screen, waitFor, within } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import type { CreatedLot } from "#source/contract/api.ts";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";
import { apiClient, jsonOf, newGroupPath } from "#tests/support/api-client.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";

const FIRST_EMAIL = "first@example.test";
const PRICE_IN_CENTS = 9_000_000;
const DEAL_MEMBER_COUNT = 3;

async function openReferenceLot(): Promise<string> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/app/opportunities/${opportunity.id}`);
  await screen.findByRole("heading", { level: 1 });
  return opportunity.id;
}

async function openNewLot(): Promise<string> {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const created = await jsonOf<CreatedLot>(
    client.post(`${await newGroupPath(client)}/opportunities`, {
      address: "Rua A, 1",
      city: "Aracaju",
      kind: "house",
      priceInCents: PRICE_IN_CENTS,
      saleType: "judicial",
      state: "se",
    }),
  );
  openApplication(`/app/opportunities/${created.opportunity.id}`);
  await screen.findByRole("heading", { level: 1 });
  return created.opportunity.id;
}

function section(name: string): HTMLElement {
  return screen.getByRole("heading", { level: 2, name }).closest("section") ?? document.body;
}

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

test("shows the deal of the group with the pocket limits, tasks, and records", async () => {
  const opportunityId = await openReferenceLot();
  const deal = section("Membros");
  expect(within(deal).getAllByRole("listitem")).toHaveLength(DEAL_MEMBER_COUNT);
  expect(deal).toHaveTextContent("Limita o grupo");
  expect(deal).toHaveTextContent("Lance máximo pelo bolso");
  expect(within(deal).getByRole("link", { name: "Simular outro grupo" })).toHaveAttribute(
    "href",
    `/app/opportunities/${opportunityId}/group-simulation`,
  );
  expect(section("Pendências abertas")).toHaveTextContent("Por quê");
  expect(section("Histórico")).toHaveTextContent("list.csv");
  expect(section("Tudo o que foi registrado neste lote")).toHaveTextContent("Mostrar os");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("joins the deal, sets the shares, and changes a member", async () => {
  await openNewLot();
  fireEvent.click(within(section("Membros")).getByRole("button", { name: "Entrar neste negócio" }));
  const contribution = await within(section("Membros")).findByLabelText("Aporte máximo");
  type(contribution, "40.000,00");
  fireEvent.click(
    within(contribution.closest("form") ?? document.body).getByRole("button", { name: "Salvar" }),
  );
  await waitFor(() => {
    expect(within(section("Membros")).getByLabelText("Aporte máximo")).toHaveValue("40000,00");
  });
  fireEvent.change(within(section("Membros")).getByLabelText("Cotas"), {
    target: { value: "proportional" },
  });
  fireEvent.click(
    within(section("Membros")).getAllByRole("button", { name: "Salvar" })[0] ?? document.body,
  );
  await waitFor(() => {
    expect(within(section("Membros")).getByLabelText("Cotas")).toHaveValue("proportional");
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("records the purchase structure and a vote to enter the auction", async () => {
  await openNewLot();
  const terms = section("Estrutura da compra e regra de saída");
  fireEvent.change(within(terms).getByLabelText("Estrutura da compra"), {
    target: { value: "company" },
  });
  type(within(terms).getByLabelText("Regra para sair antes da venda"), "Vende ao grupo");
  fireEvent.click(within(terms).getByRole("button", { name: "Salvar" }));
  await waitFor(() => {
    expect(
      within(section("Estrutura da compra e regra de saída")).getByLabelText("Estrutura da compra"),
    ).toHaveValue("company");
  });
  fireEvent.click(within(section("Votação")).getByRole("button", { name: "A favor" }));
  await waitFor(() => {
    expect(section("Votação")).toHaveTextContent("A favor: owner");
  });
});

test("asks to confirm a placed bid, records it, and changes or removes it", async () => {
  await openReferenceLot();
  const bids = section("Lances deste lote");
  type(within(bids).getByLabelText("Caução"), "muito");
  fireEvent.click(within(bids).getByRole("button", { name: "Registrar o lance" }));
  await expect(within(bids).findByRole("alert")).resolves.toHaveTextContent(
    "A caução precisa ser um valor de zero ou mais.",
  );
  type(within(bids).getByLabelText("Caução"), "5.000,00");
  fireEvent.change(within(bids).getByLabelText("Situação"), { target: { value: "placed" } });
  fireEvent.click(within(bids).getByRole("button", { name: "Registrar o lance" }));
  const confirmation = await within(bids).findByRole("group");
  expect(confirmation).toHaveTextContent("R$ 78.556,78");
  expect(confirmation).toHaveTextContent("Caução R$ 5.000,00");
  fireEvent.click(within(confirmation).getByRole("button", { name: "Voltar sem registrar" }));
  await within(bids).findByLabelText("Caução");
  fireEvent.change(within(bids).getByLabelText("Situação"), { target: { value: "placed" } });
  fireEvent.click(within(bids).getByRole("button", { name: "Registrar o lance" }));
  fireEvent.click(
    within(await within(bids).findByRole("group")).getByRole("button", {
      name: "Registrar o lance dado",
    }),
  );
  await waitFor(() => {
    expect(within(section("Lances deste lote")).getByRole("listitem")).toHaveTextContent("Dado");
  });
  fireEvent.click(within(section("Lances deste lote")).getByRole("button", { name: "Superado" }));
  await waitFor(() => {
    expect(within(section("Lances deste lote")).getByRole("listitem")).toHaveTextContent(
      "Superado",
    );
  });
  fireEvent.click(within(section("Lances deste lote")).getByRole("button", { name: "Remover" }));
  await waitFor(() => {
    expect(within(section("Lances deste lote")).queryByRole("listitem")).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("records a planned bid and moves the card by hand", async () => {
  await openNewLot();
  const bids = section("Lances deste lote");
  type(within(bids).getByLabelText("Lance"), "85.000,00");
  fireEvent.click(within(bids).getByRole("button", { name: "Registrar o lance" }));
  await waitFor(() => {
    expect(within(section("Lances deste lote")).getByRole("listitem")).toHaveTextContent(
      "R$ 85.000,00 · Planejado",
    );
  });
  const move = section("Mover");
  fireEvent.click(within(move).getByRole("button", { name: "Mover" }));
  await expect(within(move).findByRole("alert")).resolves.toHaveTextContent(
    "O card já está nessa coluna.",
  );
  fireEvent.change(within(move).getByLabelText("Quadro"), { target: { value: "in-analysis" } });
  fireEvent.click(within(move).getByRole("button", { name: "Mover" }));
  await waitFor(() => {
    expect(document.querySelector("header.lot-header .label")).toHaveTextContent("Em análise");
  });
});
