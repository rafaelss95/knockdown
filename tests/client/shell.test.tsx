import { fireEvent, render, screen } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { Application } from "#source/client/application.tsx";
import { markupProblems } from "#tests/client/clean-markup.ts";

function open(path: string): void {
  window.history.pushState({}, "", path);
  render(() => <Application />);
}

test("shows the missing page inside the shell with the links to the groups", async () => {
  open("/app/nowhere");
  await expect(screen.findByRole("heading", { name: "Não encontrado" })).resolves.toBeVisible();
  expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute(
    "href",
    "#content",
  );
  expect(screen.getByRole("link", { name: "Knockdown" })).toHaveAttribute("href", "/app/");
  expect(screen.getByRole("navigation")).toHaveTextContent("Grupos");
  expect(screen.getByRole("link", { name: "Abrir seus grupos" })).toHaveAttribute(
    "href",
    "/groups",
  );
  expect(document.title).toBe("Não encontrado · Knockdown");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("links every screen of the group the page belongs to", async () => {
  open("/app/groups/group-one");
  await screen.findByRole("heading", { name: "Não encontrado" });
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links).toEqual(
    expect.arrayContaining([
      "/groups/group-one",
      "/groups/group-one/board",
      "/groups/group-one/bids",
      "/groups/group-one/import",
      "/groups/group-one/settings",
    ]),
  );
});

test("cycles the theme and keeps the choice in the browser", async () => {
  document.documentElement.setAttribute("data-theme", "light");
  open("/app/nowhere");
  const button = await screen.findByRole("button", { name: "Tema" });
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "system");
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(window.localStorage.getItem("theme")).toBe("light");
});
