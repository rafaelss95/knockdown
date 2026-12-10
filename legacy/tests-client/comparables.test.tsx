import { fireEvent, screen, waitFor, within } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { importLots } from "#source/application/list-import.ts";
import { signIn } from "#source/application/people.ts";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";
import { apiClient, newGroupPath } from "#tests/support/api-client.ts";
import { sampleLot } from "#tests/support/ports.ts";

const OWNER_EMAIL = "owner@example.test";
const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

test("records a listing, suggests a sale price, and uses it", async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace("/api/groups/", "");
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(
    worker.ports,
    owner,
    groupId,
    [sampleLot({ privateAreaInSquareDecimeters: LOT_AREA_IN_SQUARE_DECIMETERS })],
    "list.csv",
  );
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${opportunity?.id ?? ""}`);
  const heading = await screen.findByRole("heading", {
    level: 2,
    name: "Comparáveis de mercado",
  });
  const panel = heading.closest("section") ?? document.body;
  expect(panel).toHaveTextContent("Nenhum anúncio registrado");
  type(within(panel).getByLabelText("Link do anúncio"), "https://www.olx.com.br/anuncio/1");
  type(within(panel).getByLabelText("Preço pedido (R$)"), "300.000,00");
  type(within(panel).getByLabelText("Área (m²)"), "60");
  fireEvent.change(within(panel).getByLabelText("Onde fica"), { target: { value: "street" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Registrar o anúncio" }));
  await waitFor(() => {
    expect(panel).toHaveTextContent(/1 anúncio · mediana de R\$\s5\.000,00 por m²/u);
  });
  expect(panel).toHaveTextContent("Mesma rua");
  expect(panel).toHaveTextContent("Com menos de 3 anúncios a mediana é fraca.");
  expect(panel).toHaveTextContent(/Venda sugerida: R\$\s225\.000,00/u);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole("button", { name: "Usar como preço de venda" }));
  await waitFor(() => {
    expect(worker.requests).toContain(
      `POST /api/opportunities/${opportunity?.id ?? ""}/comparables/sale-price`,
    );
  });
  fireEvent.click(within(panel).getByRole("button", { name: "Remover" }));
  await expect(within(panel).findByText(/Nenhum anúncio registrado/u)).resolves.toBeVisible();
  expect(within(panel).getByLabelText("Data da consulta")).not.toHaveValue("");
  type(within(panel).getByLabelText("Preço pedido (R$)"), "0");
  type(within(panel).getByLabelText("Link do anúncio"), "https://www.olx.com.br/anuncio/2");
  type(within(panel).getByLabelText("Área (m²)"), "60");
  fireEvent.click(within(panel).getByRole("button", { name: "Registrar o anúncio" }));
  await expect(within(panel).findByRole("alert")).resolves.toHaveTextContent(
    "Digite o preço pedido no anúncio, maior que zero.",
  );
});
