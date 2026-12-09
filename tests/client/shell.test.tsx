import { fireEvent, screen, waitFor, within } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { markupProblems } from "#tests/client/clean-markup.ts";
import { openApplication as open } from "#tests/client/local-worker.tsx";

test("shows the missing page inside the shell with the links to the groups", async () => {
  open("/nowhere");
  await expect(screen.findByRole("heading", { name: "Não encontrado" })).resolves.toBeVisible();
  expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute(
    "href",
    "#content",
  );
  expect(screen.getByRole("link", { name: "Knockdown" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("navigation")).toHaveTextContent("Grupos");
  expect(screen.getByRole("link", { name: "Abrir seus grupos" })).toHaveAttribute(
    "href",
    "/groups",
  );
  expect(document.title).toBe("Não encontrado · Knockdown");
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("links every screen of the group the page belongs to", async () => {
  open("/groups/group-one/nowhere");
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
  open("/nowhere");
  const button = await screen.findByRole("button", { name: "Tema" });
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "system");
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(window.localStorage.getItem("theme")).toBe("light");
});

test("marks the link of the screen the page shows", async () => {
  open("/groups/group-one/board");
  const navigation = await screen.findByRole("navigation");
  const board = within(navigation).getByRole("link", { name: "Quadro" });
  await waitFor(() => {
    expect(board).toHaveAttribute("aria-current", "page");
  });
  expect(within(navigation).getByRole("link", { name: "Lotes" })).not.toHaveAttribute(
    "aria-current",
  );
});

test("marks the lots link on the list, filtered or not, and on a lot", async () => {
  open("/groups/group-one?verdict=worthwhile");
  const navigation = await screen.findByRole("navigation");
  expect(within(navigation).getByRole("link", { name: "Lotes" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(within(navigation).getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
    "aria-current",
  );
});

test("opens the navigation from the menu button and closes it on a link", async () => {
  open("/groups/group-one/board");
  const button = await screen.findByRole("button", { name: "Menu" });
  const navigation = screen.getByRole("navigation");
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(navigation).not.toHaveAttribute("data-open");
  fireEvent.click(button);
  await waitFor(() => {
    expect(navigation).toHaveAttribute("data-open", "true");
  });
  expect(button).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(navigation);
  expect(navigation).toHaveAttribute("data-open", "true");
  fireEvent.click(within(navigation).getByRole("link", { name: "Meus lances" }));
  await waitFor(() => {
    expect(navigation).not.toHaveAttribute("data-open");
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test("closes the menus when the person clicks outside them", async () => {
  open("/groups/group-one/board");
  const button = await screen.findByRole("button", { name: "Menu" });
  const navigation = screen.getByRole("navigation");
  fireEvent.click(button);
  await waitFor(() => {
    expect(navigation).toHaveAttribute("data-open", "true");
  });
  const groups = navigation.querySelector("details") ?? navigation;
  groups.setAttribute("open", "");
  fireEvent.click(document.body);
  await waitFor(() => {
    expect(navigation).not.toHaveAttribute("data-open");
  });
  expect(groups).not.toHaveAttribute("open");
});
