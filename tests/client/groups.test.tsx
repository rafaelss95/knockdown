import { fireEvent, screen } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { createGroup, groupsOf, signIn } from "#source/application/people.ts";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication, serveLocalWorker } from "#tests/client/local-worker.tsx";

const OWNER_EMAIL = "owner@example.test";

test("lists no group at first and explains how to start", async () => {
  serveLocalWorker();
  openApplication("/app/groups");
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Grupos");
  expect(screen.getByLabelText("Nome do grupo")).toBeRequired();
  expect(document.title).toBe("Grupos · Knockdown");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("lists the groups of the person with a link to each one", async () => {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, "Sócios de Aracaju");
  openApplication("/app/groups");
  const link = await screen.findByRole("link", { name: "Sócios de Aracaju" });
  expect(link).toHaveAttribute("href", `/app/groups/${group.id}`);
  expect(screen.queryByText(/Crie um grupo/u)).toBeNull();
});

test("creates a group and opens its lots", async () => {
  const worker = serveLocalWorker();
  openApplication("/app/groups");
  const field = await screen.findByLabelText("Nome do grupo");
  fireEvent.input(field, { target: { value: "  Sócios  " } });
  fireEvent.click(screen.getByRole("button", { name: "Criar o grupo" }));
  await expect(screen.findByRole("heading", { name: "Sócios" })).resolves.toBeVisible();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const [group] = await groupsOf(worker.ports, owner);
  expect(window.location.pathname).toBe(`/app/groups/${group?.id ?? ""}`);
  expect(worker.requests).toEqual([
    "GET /api/groups",
    "POST /api/groups",
    `GET /api/groups/${group?.id ?? ""}`,
  ]);
});

test("shows the problem when the name is blank and keeps the form", async () => {
  serveLocalWorker();
  openApplication("/app/groups");
  const field = await screen.findByLabelText("Nome do grupo");
  fireEvent.input(field, { target: { value: "   " } });
  fireEvent.submit(field.closest("form") ?? field);
  await expect(screen.findByRole("alert")).resolves.toHaveTextContent("Digite um nome.");
  expect(screen.getByRole("button", { name: "Criar o grupo" })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("opens the groups from the start page when the person has none", async () => {
  serveLocalWorker();
  openApplication("/app/");
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(window.location.pathname).toBe("/app/groups");
});
