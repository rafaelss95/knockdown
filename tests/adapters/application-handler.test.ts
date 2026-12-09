import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import type { RejectedRow } from "#source/adapters/caixa/caixa-list.ts";
import type { Ports } from "#source/application/ports.ts";
import {
  developmentAuthentication,
  refuseEveryone,
} from "#source/adapters/access/authentication.ts";
import { decodeListFile } from "#source/adapters/caixa/caixa-list.ts";
import { handleRequest } from "#source/adapters/http/application-handler.ts";
import { HEAD_LINE_COUNT } from "#source/adapters/http/list-parts.ts";
import { HttpStatus } from "#source/adapters/http/responses.ts";
import { runDailyJob } from "#source/application/board-automation.ts";
import { importLots } from "#source/application/list-import.ts";
import { classProblems } from "#source/checks/class-rules.ts";
import { hrefProblems } from "#source/checks/href-rules.ts";
import { pageIdentifierProblems } from "#source/checks/identifier-rules.ts";
import { labelProblems } from "#source/checks/label-rules.ts";
import { repositoryRoot } from "#tests/repository-root.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";
import { sampleLot, testPorts } from "#tests/support/ports.ts";

const ORIGIN = "http://localhost";
const OWNER_EMAIL = "owner@example.test";
const LONG_LIST_COUNT = 60;
const LOTS_PER_PAGE = 50;
const LOWER_PRICE_IN_CENTS = 7_000_000;
const COMMISSION_IN_BASIS_POINTS = 500;
const TEST_PART_LINE_COUNT = 3;

function client(ports: Ports, email: string = OWNER_EMAIL): Client {
  const dependencies = { authenticate: developmentAuthentication(email), ports };
  return {
    get: async (path) => handleRequest(new Request(`${ORIGIN}${path}`), dependencies),
    post: async (path, body) =>
      handleRequest(
        new Request(`${ORIGIN}${path}`, {
          body,
          headers: { Origin: ORIGIN },
          method: "POST",
        }),
        dependencies,
      ),
  };
}

function form(fields: Readonly<Record<string, string>>): FormData {
  const data = new FormData();
  for (const [name, item] of Object.entries(fields)) {
    data.append(name, item);
  }
  return data;
}

function expectCleanMarkup(markup: string): void {
  expect(hrefProblems("page.html", markup)).toEqual([]);
  expect(classProblems("page.html", markup)).toEqual([]);
  expect(labelProblems("page.html", markup)).toEqual([]);
  expect(pageIdentifierProblems("page.html", markup)).toEqual([]);
  expect(markup.includes(" style=")).toBe(false);
}

async function startGroup(ports: Ports): Promise<string> {
  const response = await client(ports).post("/groups", form({ name: "Partners" }));
  return response.headers.get("Location") ?? "";
}

test("signs a person in, starts a group, and imports the CAIXA list", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const home = await browser.get("/");
  expect(home.headers.get("Location")).toBe("/groups");
  const groupsPage = await browser.get("/groups");
  expect(groupsPage.status).toBe(HttpStatus.OK);
  const groupPath = await startGroup(ports);
  expect(groupPath).toMatch(/^\/groups\/id-\d+$/u);
  const listedGroups = await browser.get("/groups");
  const groupsMarkup = await listedGroups.text();
  expect(groupsMarkup).toContain(`<a class="lot-title" href="${groupPath}">Partners</a>`);
  expectCleanMarkup(groupsMarkup);
  const upload = new FormData();
  const file = readFileSync(join(repositoryRoot(), "tests", "fixtures", "caixa-list-se.csv"));
  upload.append("file", new File([file], "list-se.csv", { type: "text/csv" }));
  const imported = await browser.post(`${groupPath}/import`, upload);
  const importMarkup = await imported.text();
  expect(imported.status).toBe(HttpStatus.OK);
  expect(importMarkup).toContain("<dt>Linhas não lidas</dt>");
  expect(importMarkup).toContain("Linha 8: Falta o número do imóvel");
  expectCleanMarkup(importMarkup);
  const list = await browser.get(groupPath);
  const listMarkup = await list.text();
  expect(listMarkup).toContain("RUA EXEMPLO, N. 100, APTO 201");
  expect(listMarkup).toContain('<h2 id="activity-title">O que mudou</h2>');
  expect(listMarkup).toContain("Fora da busca salva: 0 · Linhas não lidas: 1 · SE · list-se.csv");
  expect(listMarkup).toContain('<p class="muted">Localização pendente - SE · Venda direta</p>');
  expect(listMarkup).toContain("Preço pendente");
  const listedLots = await ports.opportunities.forGroup(groupPath.replace("/groups/", ""));
  const land = listedLots.find((opportunity) => opportunity.lot.priceInCents == null);
  const landPage = await browser.get(`/opportunities/${land?.id ?? ""}`);
  const landMarkup = await landPage.text();
  expect(landMarkup).toContain('<p class="muted">Localização pendente - SE · Venda direta</p>');
  expect(landMarkup).not.toContain("Preço  ·");
  expect(landMarkup).toContain("Esperando: owner");
  expect(listMarkup).toContain('<p class="label">Esperando: owner</p>');
  expectCleanMarkup(listMarkup);
  const filtered = await browser.get(`${groupPath}?kind=house&city=socorro`);
  const filteredMarkup = await filtered.text();
  expect(filteredMarkup).toContain("Mostrando 1 de 4 lotes");
  expect(filteredMarkup).toContain('<option selected value="house">');
  expect(filteredMarkup).not.toContain("Apartamento · RUA EXEMPLO");
  expectCleanMarkup(filteredMarkup);
  const unmatched = await browser.get(`${groupPath}?kind=land&city=aracaju`);
  await expect(unmatched.text()).resolves.toContain("Nenhum lote atende a esses filtros.");
  const boardPage = await browser.get(`${groupPath}/board`);
  expectCleanMarkup(await boardPage.text());
  const ruleSaved = await browser.post(
    `${groupPath}/rules`,
    form({ rule: "everyone", subject: "triage" }),
  );
  expect(ruleSaved.headers.get("Location")).toBe(`${groupPath}/settings`);
  const ruleRejected = await browser.post(
    `${groupPath}/rules`,
    form({ rule: "dice", subject: "triage" }),
  );
  expect(ruleRejected.status).toBe(HttpStatus.BAD_REQUEST);
  const settingsPage = await browser.get(`${groupPath}/settings`);
  const settingsMarkup = await settingsPage.text();
  expect(settingsMarkup).toContain("Métricas do piloto");
  expect(settingsMarkup).toContain("<dt>Lances acima do teto do grupo</dt>");
  expectCleanMarkup(settingsMarkup);
  const importPage = await browser.get(`${groupPath}/import`);
  expect(importPage.status).toBe(HttpStatus.OK);
});

async function sendListInParts(
  browser: Client,
  groupPath: string,
  lines: readonly string[],
): Promise<FormData> {
  const head = lines.slice(0, HEAD_LINE_COUNT);
  const totals = { changed: 0, created: 0, skipped: 0, unchanged: 0 };
  const listed: string[] = [];
  const states = new Set<string>();
  const rejected: string[] = [];
  for (let start = 0; start < lines.length; start += TEST_PART_LINE_COUNT) {
    const response = await browser.post(
      `${groupPath}/import/parts`,
      JSON.stringify({
        firstLineNumber: start + 1,
        head,
        lines: lines.slice(start, start + TEST_PART_LINE_COUNT),
        origin: "list-se.csv",
      }),
    );
    expect(response.status).toBe(HttpStatus.OK);
    const part: PartResponse = await response.json();
    totals.changed += part.changed;
    totals.created += part.created;
    totals.skipped += part.skipped;
    totals.unchanged += part.unchanged;
    listed.push(...part.listedIdentifiers);
    rejected.push(...part.rejectedRows.map((row) => `${String(row.lineNumber)}:${row.problem}`));
    for (const state of part.states) {
      states.add(state);
    }
  }
  return form({
    changed: String(totals.changed),
    created: String(totals.created),
    listed: listed.join(" "),
    origin: "list-se.csv",
    rejected: rejected.join(" "),
    skipped: String(totals.skipped),
    states: [...states].join(" "),
    unchanged: String(totals.unchanged),
  });
}

test("imports the CAIXA list in parts and ends on the same result page", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const importPage = await browser.get(`${groupPath}/import`);
  const importMarkup = await importPage.text();
  expect(importMarkup).toContain(`data-parts-path="${groupPath}/import/parts"`);
  expect(importMarkup).toContain(`action="${groupPath}/import/finish"`);
  expect(importMarkup).toMatch(/data-problem="missing-header"\s+hidden/u);
  expectCleanMarkup(importMarkup);
  const file = readFileSync(join(repositoryRoot(), "tests", "fixtures", "caixa-list-se.csv"));
  const lines = decodeListFile(file).split(/\r?\n/u);
  const finished = await browser.post(
    `${groupPath}/import/finish`,
    await sendListInParts(browser, groupPath, lines),
  );
  const finishedMarkup = await finished.text();
  expect(finished.status).toBe(HttpStatus.OK);
  expect(finishedMarkup).toContain("<dt>Novos</dt>");
  expect(finishedMarkup).toContain("Linha 8: Falta o número do imóvel");
  expectCleanMarkup(finishedMarkup);
  const list = await browser.get(groupPath);
  const listMarkup = await list.text();
  expect(listMarkup).toContain("RUA EXEMPLO, N. 100, APTO 201");
  expect(listMarkup).toContain("Fora da busca salva: 0 · Linhas não lidas: 1 · SE · list-se.csv");
});

test("answers a part without the CAIXA header and refuses broken parts and summaries", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const foreign = await browser.post(
    `${groupPath}/import/parts`,
    JSON.stringify({ firstLineNumber: 1, head: ["name;value"], lines: ["a;1"], origin: "x.csv" }),
  );
  expect(foreign.status).toBe(HttpStatus.OK);
  await expect(foreign.json()).resolves.toMatchObject({
    created: 0,
    problem: "missing-header",
  });
  const broken = await browser.post(`${groupPath}/import/parts`, "not json");
  expect(broken.status).toBe(HttpStatus.BAD_REQUEST);
  await expect(broken.text()).resolves.toContain("Recarregue a página e envie o arquivo de novo.");
  const brokenSummary = await browser.post(
    `${groupPath}/import/finish`,
    form({ origin: "x.csv", states: "Sergipe" }),
  );
  expect(brokenSummary.status).toBe(HttpStatus.BAD_REQUEST);
  const stranger = client(ports, "stranger@example.test");
  const foreignGroup = await stranger.post(
    `${groupPath}/import/parts`,
    JSON.stringify({ firstLineNumber: 1, head: ["name;value"], lines: ["a;1"], origin: "x.csv" }),
  );
  expect(foreignGroup.status).toBe(HttpStatus.MISSING);
});

test("edits a lot until it reproduces the reference example", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const groupId = groupPath.split("/").at(-1) ?? "";
  await browser.post(
    `${groupPath}/search`,
    form({ cities: "Aracaju", maximumPrice: "200000.00", minimumDiscount: "10.00", states: "se" }),
  );
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({
      address: "Rua Exemplo, 100",
      city: "Aracaju",
      kind: "apartment",
      price: "78556.78",
      saleType: "extrajudicial",
      state: "se",
    }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  expect(lotPath).toMatch(/^\/opportunities\//u);
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  const scenarioBefore = await browser.get(lotPath);
  expectCleanMarkup(await scenarioBefore.text());
  const stored = await ports.scenarios.find(opportunity?.id ?? "");
  for (const line of stored?.costLines ?? []) {
    await browser.post(`${lotPath}/cost-lines/${line.id}/remove`, new FormData());
  }
  await browser.post(
    `${lotPath}/cost-lines`,
    form({
      evidence: "hypothesis",
      group: "acquisition",
      kind: "aggregate",
      label: "Costs and income tax",
      parameter: "33574.11",
      source: "",
      timing: "before-sale",
    }),
  );
  await browser.post(
    `${lotPath}/scenario`,
    form({
      evidence: "hypothesis",
      monthsToSale: "12",
      plannedBid: "78556.78",
      salePrice: "135000.00",
      source: "",
      targetProfit: "0",
    }),
  );
  const page = await browser.get(lotPath);
  const markup = await page.text();
  expect(markup).toContain("R$\u00A022.869,11");
  expect(markup).toContain("20,40%");
  expect(markup).toContain("16,94%");
  expectCleanMarkup(markup);
  const simulation = await browser.get(`${lotPath}/simulation?bid=101425.89`);
  await expect(simulation.json()).resolves.toMatchObject({ geometry: { isLoss: false } });
  const losing = await browser.get(`${lotPath}/simulation?bid=110000.00`);
  await expect(losing.json()).resolves.toMatchObject({ geometry: { isLoss: true } });
  const dossier = await browser.get(`${lotPath}/dossier`);
  expectCleanMarkup(await dossier.text());
  const csv = await browser.get(`${lotPath}/costs.csv`);
  await expect(csv.text()).resolves.toContain("Costs and income tax,acquisition,aggregate");
  await browser.post(
    `${lotPath}/cost-lines`,
    form({
      evidence: "hypothesis",
      group: "acquisition",
      itemized: "yes",
      kind: "fixed",
      label: "Deed and registry",
      parameter: "1000.00",
      source: "",
      timing: "before-sale",
    }),
  );
  const itemizedPage = await browser.get(lotPath);
  const itemizedMarkup = await itemizedPage.text();
  expect(itemizedMarkup).toContain("Falta detalhar R$\u00A032.574,11");
  expect(itemizedMarkup).toContain("R$\u00A022.869,11");
  expectCleanMarkup(itemizedMarkup);
});

test("keeps a typed formula inert in the cost sheet file", async () => {
  const { opportunity, ports } = await referenceDeal();
  const browser = client(ports, "first@example.test");
  const lotPath = `/opportunities/${opportunity.id}`;
  await browser.post(
    `${lotPath}/cost-lines`,
    form({
      evidence: "reported",
      group: "acquisition",
      kind: "fixed",
      label: "=1+1",
      parameter: "10.00",
      source: "@notice",
      timing: "before-sale",
    }),
  );
  const csv = await browser.get(`${lotPath}/costs.csv`);
  await expect(csv.text()).resolves.toContain(
    "'=1+1,acquisition,fixed,before-sale,reported,'@notice,10.00",
  );
});

test("edits a percentage line of the cost sheet through its form", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const groupId = groupPath.split("/").at(-1) ?? "";
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua J, 10", kind: "house", price: "100000.00", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  await browser.get(lotPath);
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  const stored = await ports.scenarios.find(opportunity?.id ?? "");
  const commission = stored?.costLines.find((line) => line.label === "Comissão do leiloeiro");
  const edited = await browser.post(
    `${lotPath}/cost-lines/${commission?.id ?? ""}`,
    form({
      evidence: "reported",
      group: "acquisition",
      kind: "percentage-of-bid",
      label: "Comissão do leiloeiro",
      parameter: "5.00",
      source: "Auction notice",
      timing: "before-sale",
    }),
  );
  expect(edited.status).toBe(HttpStatus.SEE_OTHER);
  const saved = await ports.scenarios.find(opportunity?.id ?? "");
  expect(saved?.costLines.find((line) => line.id === commission?.id)).toMatchObject({
    evidence: { evidenceClass: "reported", source: "Auction notice" },
    rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
  });
  const page = await browser.get(lotPath);
  const parameterField = new RegExp(
    `id="${commission?.id ?? ""}-parameter"\\s+inputmode="decimal"\\s+name="parameter"\\s+type="text"\\s+value="5,00"`,
    "u",
  );
  await expect(page.text()).resolves.toMatch(parameterField);
});

test("runs the group decisions through forms", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const groupId = groupPath.split("/").at(-1) ?? "";
  await browser.post(`${groupPath}/members`, form({ email: "partner@example.test" }));
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({
      address: "Rua B, 1",
      kind: "house",
      price: "50000.00",
      saleType: "extrajudicial",
      state: "SE",
    }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  const voted = await browser.post(
    `${lotPath}/votes`,
    form({ back: groupPath, choice: "for", subject: "triage" }),
  );
  expect(voted.headers.get("Location")).toBe(groupPath);
  const votedList = await browser.get(groupPath);
  const votedMarkup = await votedList.text();
  expect(votedMarkup).toMatch(/aria-pressed="true"\s+name="choice"\s+type="submit"\s+value="for"/u);
  expect(votedMarkup).toMatch(
    /aria-pressed="false"\s+name="choice"\s+type="submit"\s+value="against"/u,
  );
  await browser.post(
    `${lotPath}/documents`,
    form({
      noticeLink: "https://example.test/notice.pdf",
      propertyRecordLink: "https://example.test/record.pdf",
    }),
  );
  await browser.post(`${lotPath}/deal/join`, new FormData());
  const [person] = await ports.groups.members(groupId);
  await browser.post(
    `${lotPath}/deal/members/${person?.id ?? ""}`,
    form({ maximumContribution: "60000.00", role: "bidder", typedShare: "99.99" }),
  );
  await browser.post(`${lotPath}/deal/share-mode`, form({ shareMode: "typed" }));
  const typedPage = await browser.get(lotPath);
  await expect(typedPage.text()).resolves.toContain(
    "As cotas digitadas precisam somar 100,00%. Faltam: 0,01%",
  );
  await browser.post(`${lotPath}/deal/share-mode`, form({ shareMode: "proportional" }));
  await browser.post(
    `${lotPath}/deal/terms`,
    form({ exitRule: "Agreed with the lawyer", purchaseStructure: "company" }),
  );
  await browser.post(`${lotPath}/move`, form({ reason: "", to: "in-analysis" }));
  const answered = await browser.post(
    `${lotPath}/checklist`,
    form({ item: "liens", note: "None found", source: "Record", status: "clear" }),
  );
  expect(answered.status).toBe(HttpStatus.SEE_OTHER);
  const unanswered = await browser.post(
    `${lotPath}/checklist`,
    form({ item: "x", status: "clear" }),
  );
  expect(unanswered.status).toBe(HttpStatus.BAD_REQUEST);
  const review = new FormData();
  for (const [name, item] of [
    ["profession", "lawyer"],
    ["professionalName", "Ana Souza"],
    ["registrationNumber", "OAB/SE 1234"],
    ["reviewedOn", "2026-12-08"],
    ["scope", "Company structure fits the notice"],
    ["subjects", "purchase-structure"],
    ["subjects", "liens"],
  ]) {
    review.append(name ?? "", item ?? "");
  }
  const reviewed = await browser.post(`${lotPath}/reviews`, review);
  expect(reviewed.status).toBe(HttpStatus.SEE_OTHER);
  const reviewPosts = await Promise.all([
    browser.post(`${lotPath}/reviews`, form({ profession: "astrologer" })),
    browser.post(`${lotPath}/reviews`, form({ profession: "lawyer", subjects: "weather" })),
  ]);
  expect(reviewPosts.map((response) => response.status)).toEqual([
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
  ]);
  const bidTerms = { deposit: "5000.00", paymentMethod: "cash", stage: "1" };
  const confirmation = await browser.post(
    `${lotPath}/bids`,
    form({ amount: "40000.00", status: "placed", ...bidTerms }),
  );
  const confirmationMarkup = await confirmation.text();
  expect(confirmationMarkup).toContain("Registrar o lance dado");
  expect(confirmationMarkup).toContain("Praça 1 · Caução R$\u00A05.000,00 · À vista");
  expectCleanMarkup(confirmationMarkup);
  const badDeposit = await browser.post(
    `${lotPath}/bids`,
    form({ amount: "40000.00", deposit: "lots", status: "planned" }),
  );
  await expect(badDeposit.text()).resolves.toContain(
    "A caução precisa ser um valor de zero ou mais.",
  );
  await browser.post(
    `${lotPath}/bids`,
    form({ amount: "40000.00", confirmed: "yes", status: "placed", ...bidTerms }),
  );
  const lotWithBid = await browser.get(lotPath);
  const lotWithBidMarkup = await lotWithBid.text();
  expect(lotWithBidMarkup).toContain("Praça 1 · Caução R$\u00A05.000,00 · À vista");
  expect(lotWithBidMarkup).toMatch(/8 de dez\. de 2026 · Advogado ·\s+Ana Souza/u);
  expect(lotWithBidMarkup).toMatch(/Ônus na matrícula[^·]*·\s+Sem problema · None found · Record/u);
  const dossierWithAnswer = await browser.get(`${lotPath}/dossier`);
  await expect(dossierWithAnswer.text()).resolves.toMatch(
    /Ônus na matrícula[^·]*·\s+Sem problema · None found · Record/u,
  );
  expect(lotWithBidMarkup).toContain("Tudo o que foi registrado neste lote");
  expect(lotWithBidMarkup).toContain("Respondeu um item do checklist");
  expectCleanMarkup(lotWithBidMarkup);
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  const bidsPage = await browser.get(`${groupPath}/bids`);
  const bidsMarkup = await bidsPage.text();
  expect(bidsMarkup).toContain("R$\u00A040.000,00");
  expect(bidsMarkup).toContain('<td data-label="Titular do lance">owner</td>');
  expect(bidsMarkup).toContain('<td class="number" data-label="Minha cota">R$\u00A040.000,00</td>');
  expectCleanMarkup(bidsMarkup);
  const [placed] = await ports.bids.forOpportunity(opportunity?.id ?? "");
  await browser.post(`${lotPath}/bids/${placed?.id ?? ""}/status`, form({ status: "outbid" }));
  await browser.post(`${lotPath}/bids/${placed?.id ?? ""}/undo`, new FormData());
  await expect(ports.bids.forOpportunity(opportunity?.id ?? "")).resolves.toEqual([]);
  const lotPage = await browser.get(lotPath);
  const lotMarkup = await lotPage.text();
  expect(lotMarkup).toContain("Revisado por advogado");
  expect(lotMarkup).toContain("Ana Souza (OAB/SE 1234)");
  expectCleanMarkup(lotMarkup);
  const dossierPage = await browser.get(`${lotPath}/dossier`);
  await expect(dossierPage.text()).resolves.toContain("Revisões profissionais");
});

test("undoes an automatic move from the feed and resumes it from the lot page", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua D, 4", kind: "house", saleType: "judicial", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  await browser.post(`${lotPath}/move`, form({ reason: "", to: "in-analysis" }));
  await browser.post(
    `${lotPath}/documents`,
    form({
      noticeLink: "https://example.test/notice.pdf",
      propertyRecordLink: "https://example.test/record.pdf",
    }),
  );
  await runDailyJob(ports);
  const feedPage = await browser.get(groupPath);
  const feedMarkup = await feedPage.text();
  expect(feedMarkup).toContain("Lotes conferidos: 1 · Cards movidos: 0");
  expect(feedMarkup).toContain(`${lotPath}/move/undo`);
  expect(feedMarkup).toContain("Edital, Matrícula");
  expect(feedMarkup).toContain("Diligência · Os documentos foram registrados");
  expectCleanMarkup(feedMarkup);
  const undone = await browser.post(`${lotPath}/move/undo`, form({ back: groupPath }));
  expect(undone.headers.get("Location")).toBe(groupPath);
  const heldPage = await browser.get(lotPath);
  const heldMarkup = await heldPage.text();
  expect(heldMarkup).toContain("Retomar os movimentos automáticos");
  expectCleanMarkup(heldMarkup);
  const repeated = await browser.post(`${lotPath}/move/undo`, new FormData());
  expect(repeated.status).toBe(HttpStatus.BAD_REQUEST);
  const resumed = await browser.post(`${lotPath}/move/resume`, new FormData());
  expect(resumed.headers.get("Location")).toBe(lotPath);
  const [opportunity] = await ports.opportunities.forGroup(groupPath.split("/").at(-1) ?? "");
  expect(opportunity?.boardColumn).toBe("diligence");
});

test("records a debt, adds it to the cost sheet, and removes it", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua E, 5", kind: "house", saleType: "judicial", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  const debtFields = {
    description: "Unpaid tax",
    fine: "",
    interest: "60.00",
    kind: "municipal-property-tax",
    payer: "buyer",
    principal: "1200.00",
    referenceDate: "2026-12-08",
    source: "City hall portal",
    status: "open",
    year: "2025",
  };
  const recorded = await browser.post(`${lotPath}/debts`, form(debtFields));
  expect(recorded.status).toBe(HttpStatus.SEE_OTHER);
  const lotPage = await browser.get(lotPath);
  const lotMarkup = await lotPage.text();
  expect(lotMarkup).toContain("Dívidas que o comprador paga");
  expect(lotMarkup).toContain("R$\u00A01.260,00");
  expect(lotMarkup).toContain("Data de referência 8 de dez. de 2026");
  expectCleanMarkup(lotMarkup);
  const csv = await browser.get(`${lotPath}/costs.csv`);
  await expect(csv.text()).resolves.toContain("Dívidas que o comprador paga");
  const dossier = await browser.get(`${lotPath}/dossier`);
  await expect(dossier.text()).resolves.toContain("Unpaid tax");
  await browser.post(
    `${lotPath}/bids`,
    form({ amount: "50000.00", confirmed: "yes", status: "placed" }),
  );
  const [lotOpportunity] = await ports.opportunities.forGroup(groupPath.split("/").at(-1) ?? "");
  const [placed] = await ports.bids.forOpportunity(lotOpportunity?.id ?? "");
  await browser.post(`${lotPath}/bids/${placed?.id ?? ""}/status`, form({ status: "won" }));
  const wonPage = await browser.get(lotPath);
  await expect(wonPage.text()).resolves.toContain("Dos anos antes da aquisição");
  const invalid = await Promise.all([
    browser.post(`${lotPath}/debts`, form({ ...debtFields, kind: "parking-ticket" })),
    browser.post(`${lotPath}/debts`, form({ ...debtFields, principal: "a lot" })),
    browser.post(`${lotPath}/debts`, form({ ...debtFields, year: "last year" })),
    browser.post(`${lotPath}/debts`, form({ ...debtFields, source: "" })),
  ]);
  expect(invalid.map((response) => response.status)).toEqual(
    invalid.map(() => HttpStatus.BAD_REQUEST),
  );
  const [opportunity] = await ports.opportunities.forGroup(groupPath.split("/").at(-1) ?? "");
  const [stored] = await ports.debts.forOpportunity(opportunity?.id ?? "");
  await browser.post(`${lotPath}/debts/${stored?.id ?? ""}/remove`, new FormData());
  await expect(ports.debts.forOpportunity(opportunity?.id ?? "")).resolves.toEqual([]);
});

test("confirms a lot value with its source and refuses a value without evidence", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua F, 6", kind: "house", price: "90000.00", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  const confirmed = await browser.post(
    `${lotPath}/fields`,
    form({ evidence: "confirmed", field: "price", source: "Auction notice", value: "85000.00" }),
  );
  expect(confirmed.status).toBe(HttpStatus.SEE_OTHER);
  const saleType = await browser.post(
    `${lotPath}/fields`,
    form({ evidence: "reported", field: "sale-type", source: "", value: "judicial" }),
  );
  expect(saleType.status).toBe(HttpStatus.SEE_OTHER);
  const lotPage = await browser.get(lotPath);
  const lotMarkup = await lotPage.text();
  expect(lotMarkup).toContain("Preço: R$\u00A085.000,00");
  expect(lotMarkup).toContain("Auction notice");
  expectCleanMarkup(lotMarkup);
  const dossier = await browser.get(`${lotPath}/dossier`);
  const dossierMarkup = await dossier.text();
  expect(dossierMarkup).toContain("Dados do lote e suas evidências");
  expect(dossierMarkup).toContain("Gerado por owner");
  const invalid = await Promise.all([
    browser.post(`${lotPath}/fields`, form({ evidence: "confirmed", field: "color" })),
    browser.post(
      `${lotPath}/fields`,
      form({ evidence: "reported", field: "price", source: "", value: "cheap" }),
    ),
    browser.post(
      `${lotPath}/fields`,
      form({ evidence: "confirmed", field: "price", source: "", value: "1.00" }),
    ),
  ]);
  expect(invalid.map((response) => response.status)).toEqual(
    invalid.map(() => HttpStatus.BAD_REQUEST),
  );
});

test("records the sale terms and shows the next auction stage", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua G, 7", kind: "house", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  const fresh = await browser.get(lotPath);
  await expect(fresh.text()).resolves.toMatch(
    /<details open>\s*<summary>Alterar as condições de venda<\/summary>/u,
  );
  const terms = new FormData();
  for (const [name, item] of [
    ["auctioneer", "Licensed auctioneer"],
    ["stageDate", "2026-12-30"],
    ["stagePrice", "78556.78"],
    ["stageDate", ""],
    ["stagePrice", ""],
    ["commissionRule", "5% of the bid"],
    ["paymentRules", "Cash in 24 hours"],
    ["financing", "refused"],
    ["fgts", "pending"],
    ["occupancy", "occupied"],
    ["declaredDebts", "Condominium debts are the buyer's"],
    ["source", "Auction notice"],
  ]) {
    terms.append(name ?? "", item ?? "");
  }
  const saved = await browser.post(`${lotPath}/sale-terms`, terms);
  expect(saved.status).toBe(HttpStatus.SEE_OTHER);
  const lotPage = await browser.get(lotPath);
  const lotMarkup = await lotPage.text();
  expect(lotMarkup).toContain("Próxima praça: 30 de dez. de 2026");
  expect(lotMarkup).toContain("Praça 1: 30 de dez. de 2026, R$\u00A078.556,78");
  expect(lotMarkup).toContain("<dt>Regras de pagamento</dt><dd>Cash in 24 hours</dd>");
  expect(lotMarkup).toMatch(/<details>\s*<summary>Alterar as condições de venda<\/summary>/u);
  expect(lotMarkup).toContain('<span class="muted">· owner, 9 de dez. de 2026</span>');
  expectCleanMarkup(lotMarkup);
  const feed = await browser.get(groupPath);
  const feedMarkup = await feed.text();
  expect(feedMarkup).toContain("Alterou as condições de venda de um lote");
  expect(feedMarkup).toContain("Praças");
  const dossier = await browser.get(`${lotPath}/dossier`);
  await expect(dossier.text()).resolves.toContain("Não aceito neste lote");
  await browser.post(
    `${lotPath}/sale-terms`,
    form({ fgts: "pending", financing: "pending", occupancy: "vacant", source: "Notice" }),
  );
  const sparse = await browser.get(lotPath);
  await expect(sparse.text()).resolves.toContain(
    "<dt>Regras de pagamento</dt><dd>Não informado</dd>",
  );
  const invalid = await Promise.all([
    browser.post(`${lotPath}/sale-terms`, form({ fgts: "maybe", financing: "pending" })),
    browser.post(
      `${lotPath}/sale-terms`,
      form({
        fgts: "pending",
        financing: "pending",
        occupancy: "vacant",
        stageDate: "2026-12-30",
        stagePrice: "cheap",
      }),
    ),
  ]);
  expect(invalid.map((response) => response.status)).toEqual([
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
  ]);
});

test("shows the group plan of the reference deal on the lot page", async () => {
  const { opportunity, ports } = await referenceDeal();
  const page = await client(ports, "first@example.test").get(`/opportunities/${opportunity.id}`);
  const markup = await page.text();
  expect(page.status).toBe(HttpStatus.OK);
  expect(markup).toMatch(/<dt>Teto pelo bolso<\/dt>\s*<dd>R\$\s90\.000,00<\/dd>/u);
  expect(markup).toMatch(/<dt>Lance máximo pelo bolso<\/dt>\s*<dd>R\$\s56\.425,89<\/dd>/u);
  expect(markup).toContain("O bolso limita");
  expect(markup).toMatch(/<label for="typed-share-[^"]+">Cota digitada \(%\)<\/label/u);
  expect(markup).toMatch(
    /Lance R\$\s26\.185,60 ·\s+Dinheiro antes da venda R\$\s37\.376,97 ·\s+Parte do lucro R\$\s7\.623,04 ·\s+Falta R\$\s0,00/u,
  );
  expect(markup).toMatch(
    /Dinheiro antes da venda R\$\s37\.376,96 ·\s+Parte do lucro R\$\s7\.623,04 ·\s+Falta R\$\s7\.376,96/u,
  );
  expectCleanMarkup(markup);
});

test("marks a bid above the ceiling and names the fields a new list changed", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const browser = client(ports, "first@example.test");
  const lotPath = `/opportunities/${opportunity.id}`;
  await browser.post(`${lotPath}/bids`, form({ amount: "56425.90", status: "planned" }));
  await importLots(
    ports,
    first,
    opportunity.groupId,
    [sampleLot({ priceInCents: LOWER_PRICE_IN_CENTS })],
    "list-2.csv",
  );
  const page = await browser.get(lotPath);
  const markup = await page.text();
  expect(markup).toContain('<h2 id="bids-title">Lances deste lote</h2>');
  expect(markup).toContain("Este lance está acima do teto do grupo.");
  expect(markup).toMatch(/list-2\.csv ·\s+R\$\s70\.000,00 · Preço/u);
  expectCleanMarkup(markup);
});

test("shows the profit for a sale in six, twelve, and eighteen months when a cost is monthly", async () => {
  const { opportunity, ports } = await referenceDeal();
  const browser = client(ports, "first@example.test");
  const lotPath = `/opportunities/${opportunity.id}`;
  await browser.post(
    `${lotPath}/cost-lines`,
    form({
      evidence: "hypothesis",
      group: "carrying",
      kind: "monthly",
      label: "Condominium fee",
      parameter: "500.00",
      source: "",
      timing: "before-sale",
    }),
  );
  const page = await browser.get(lotPath);
  const markup = await page.text();
  expect(markup).toMatch(/<label for="new-group">Grupo de custo<\/label/u);
  expect(markup).toMatch(
    /R\$\s135\.000,00 em 6 meses\s*<\/th>\s*<td class="number" data-label="Lucro">R\$\s19\.869,11/u,
  );
  expect(markup).toMatch(
    /R\$\s135\.000,00 em 18 meses\s*<\/th>\s*<td class="number" data-label="Lucro">R\$\s13\.869,11/u,
  );
  expectCleanMarkup(markup);
});

test("simulates another group without changing the saved deal", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const groupId = groupPath.split("/").at(-1) ?? "";
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua H, 8", kind: "house", price: "78556.78", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  await browser.get(lotPath);
  const [opportunity] = await ports.opportunities.forGroup(groupId);
  const stored = await ports.scenarios.find(opportunity?.id ?? "");
  for (const line of stored?.costLines ?? []) {
    await browser.post(`${lotPath}/cost-lines/${line.id}/remove`, new FormData());
  }
  await browser.post(
    `${lotPath}/cost-lines`,
    form({
      evidence: "hypothesis",
      group: "acquisition",
      kind: "aggregate",
      label: "Costs and income tax",
      parameter: "33574.11",
      source: "",
      timing: "before-sale",
    }),
  );
  await browser.post(
    `${lotPath}/scenario`,
    form({
      evidence: "hypothesis",
      monthsToSale: "12",
      plannedBid: "78556.78",
      salePrice: "135000.00",
      source: "",
      targetProfit: "0",
    }),
  );
  await browser.post(`${lotPath}/deal/join`, new FormData());
  const [person] = await ports.groups.members(groupId);
  await browser.post(
    `${lotPath}/deal/members/${person?.id ?? ""}`,
    form({ maximumContribution: "40000.00", role: "bidder", typedShare: "" }),
  );
  const prefilled = await browser.get(`${lotPath}/group-simulation`);
  const prefilledMarkup = await prefilled.text();
  expect(prefilledMarkup).toContain('value="40000,00"');
  expectCleanMarkup(prefilledMarkup);
  const query = new URLSearchParams([
    ["shareMode", "proportional"],
    ["contribution", "40000.00"],
    ["contribution", "30000.00"],
    ["contribution", "50000.00"],
    ["contribution", ""],
  ]);
  const simulated = await browser.get(`${lotPath}/group-simulation?${query.toString()}`);
  const simulatedMarkup = await simulated.text();
  expect(simulatedMarkup).toContain("R$\u00A0120.000,00");
  expectCleanMarkup(simulatedMarkup);
  await expect(ports.opportunities.find(opportunity?.id ?? "")).resolves.toMatchObject({
    shareMode: "equal",
  });
  const alone = await browser.get(
    `${lotPath}/group-simulation?shareMode=equal&contribution=40000.00`,
  );
  const aloneMarkup = await alone.text();
  expect(aloneMarkup).toContain(
    '<li class="warning">Um negócio precisa de pelo menos dois membros</li>',
  );
  const refused = await Promise.all([
    browser.get(`${lotPath}/group-simulation?shareMode=random&contribution=1.00`),
    browser.get(`${lotPath}/group-simulation?shareMode=equal&contribution=lots`),
  ]);
  expect(refused.map((response) => response.status)).toEqual([
    HttpStatus.BAD_REQUEST,
    HttpStatus.BAD_REQUEST,
  ]);
});

test("refuses strangers, cross-origin posts, unknown pages, and invalid forms", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const refused = await handleRequest(new Request(`${ORIGIN}/groups`), {
    authenticate: refuseEveryone(),
    ports,
  });
  expect(refused.status).toBe(HttpStatus.UNAUTHORIZED);
  await expect(refused.text()).resolves.toContain("Entre com a sua conta do Google");
  const remote = await handleRequest(new Request("https://knockdown.example.test/groups"), {
    authenticate: developmentAuthentication(OWNER_EMAIL),
    ports,
  });
  expect(remote.status).toBe(HttpStatus.UNAUTHORIZED);
  const crossOrigin = await handleRequest(
    new Request(`${ORIGIN}/groups`, {
      body: form({ name: "x" }),
      headers: { Origin: "https://evil.example.test" },
      method: "POST",
    }),
    { authenticate: developmentAuthentication(OWNER_EMAIL), ports },
  );
  expect(crossOrigin.status).toBe(HttpStatus.FORBIDDEN);
  const missing = await browser.get("/nowhere");
  expect(missing.status).toBe(HttpStatus.MISSING);
  await expect(missing.text()).resolves.toContain('<a href="/">Abrir seus grupos</a>');
  const foreign = await browser.get("/opportunities/someone-else");
  expect(foreign.status).toBe(HttpStatus.MISSING);
  const invalid = await browser.post("/groups", form({ name: " " }));
  expect(invalid.status).toBe(HttpStatus.BAD_REQUEST);
  await expect(invalid.text()).resolves.toContain("<p>Digite um nome.</p>");
  const groupPath = await startGroup(ports);
  const badList = new FormData();
  badList.append("file", new File(["name;value\n"], "wrong.csv"));
  const rejected = await browser.post(`${groupPath}/import`, badList);
  expect(rejected.status).toBe(HttpStatus.BAD_REQUEST);
  const rejectedMarkup = await rejected.text();
  expect(rejectedMarkup).toContain("Este arquivo não é uma lista da CAIXA");
  expect(rejectedMarkup).toContain("N° do imóvel, UF, Cidade");
  const withoutFile = await browser.post(`${groupPath}/import`, new FormData());
  expect(withoutFile.status).toBe(HttpStatus.BAD_REQUEST);
  const badState = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "x", state: "S" }),
  );
  expect(badState.status).toBe(HttpStatus.BAD_REQUEST);
});

test("cycles the theme, even before sign-in, and keeps the visitor on the same page", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const changed = await browser.post("/theme", form({ back: "/groups" }));
  expect(changed.headers.get("Location")).toBe("/groups");
  expect(changed.headers.get("Set-Cookie")).toContain("theme=dark");
  const outside = await browser.post("/theme", form({ back: "//evil.example.test" }));
  expect(outside.headers.get("Location")).toBe("/");
  const dependencies = { authenticate: developmentAuthentication(OWNER_EMAIL), ports };
  for (const [current, next] of [
    ["dark", "light"],
    ["light", "system"],
  ] as const) {
    const cycled = await handleRequest(
      new Request(`${ORIGIN}/theme`, {
        body: form({ back: "/groups" }),
        headers: { Cookie: `theme=${current}`, Origin: ORIGIN },
        method: "POST",
      }),
      dependencies,
    );
    expect(cycled.headers.get("Set-Cookie")).toContain(`theme=${next}`);
  }
  const dark = await handleRequest(
    new Request(`${ORIGIN}/groups`, { headers: { Cookie: "theme=dark" } }),
    dependencies,
  );
  await expect(dark.text()).resolves.toContain('<html data-theme="dark" lang="pt-BR">');
  const signedOut = { authenticate: refuseEveryone(), ports };
  const beforeSignIn = await handleRequest(
    new Request(`${ORIGIN}/theme`, {
      body: form({ back: "/groups" }),
      headers: { Origin: ORIGIN },
      method: "POST",
    }),
    signedOut,
  );
  expect(beforeSignIn.status).toBe(HttpStatus.SEE_OTHER);
  expect(beforeSignIn.headers.get("Set-Cookie")).toContain("theme=dark");
  const foreign = await handleRequest(
    new Request(`${ORIGIN}/theme`, {
      body: form({ back: "/groups" }),
      headers: { Origin: "https://evil.example.test" },
      method: "POST",
    }),
    signedOut,
  );
  expect(foreign.status).toBe(HttpStatus.FORBIDDEN);
});

type Client = {
  get: (path: string) => Promise<Response>;
  post: (path: string, body: FormData | string) => Promise<Response>;
};

type PartResponse = {
  changed: number;
  created: number;
  listedIdentifiers: readonly string[];
  problem: string | null;
  rejectedRows: readonly RejectedRow[];
  skipped: number;
  states: readonly string[];
  unchanged: number;
};

test("answers every invalid form with the problem instead of a change", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const emptyBids = await browser.get(`${groupPath}/bids`);
  const emptyBidsMarkup = await emptyBids.text();
  expect(emptyBidsMarkup).toContain("Nenhum lance registrado ainda.");
  expect(emptyBidsMarkup).toContain(`href="${groupPath}/bids"`);
  const newPage = await browser.get(`${groupPath}/opportunities/new`);
  const newPageMarkup = await newPage.text();
  expect(newPageMarkup).toContain('<label for="lot-state">Estado</label>');
  expect(newPageMarkup).toContain('<label for="lot-kind">Tipo de imóvel</label>');
  expect(newPageMarkup).toContain('<label for="lot-sale-type">Modalidade de venda</label>');
  expectCleanMarkup(newPageMarkup);
  const created = await browser.post(
    `${groupPath}/opportunities`,
    form({ address: "Rua C, 3", city: "", state: "SE" }),
  );
  const lotPath = created.headers.get("Location") ?? "";
  const createdPage = await browser.get(lotPath);
  await expect(createdPage.text()).resolves.toMatch(
    /Não calculado, falta:\s+Preço de venda, Meses até a venda, Comissão do leiloeiro/u,
  );
  const invalidPosts = [
    browser.post(`${lotPath}/votes`, form({ choice: "maybe", subject: "triage" })),
    browser.post(`${lotPath}/move`, form({ reason: "", to: "nowhere" })),
    browser.post(`${lotPath}/deal/share-mode`, form({ shareMode: "random" })),
    browser.post(`${lotPath}/bids`, form({ amount: "lots", status: "planned" })),
    browser.post(`${lotPath}/bids/unknown/status`, form({ status: "sideways" })),
    browser.post(`${lotPath}/move`, form({ reason: " ", to: "discarded" })),
    browser.post(`${lotPath}/bids`, form({ amount: "1000.00", stage: "first", status: "planned" })),
  ];
  const responses = await Promise.all(invalidPosts);
  const statuses = responses.map((response) => response.status);
  expect(statuses.every((status) => status === HttpStatus.BAD_REQUEST)).toBe(true);
  await expect(responses.at(-1)?.text()).resolves.toContain("Escolha uma praça válida.");
  const planned = await browser.post(
    `${lotPath}/bids`,
    form({ amount: "1000.00", status: "planned" }),
  );
  expect(planned.headers.get("Location")).toBe(lotPath);
  const auctionVote = await browser.post(
    `${lotPath}/votes`,
    form({ choice: "against", subject: "enter-auction" }),
  );
  expect(auctionVote.headers.get("Location")).toBe(lotPath);
  const lotPage = await browser.get(lotPath);
  const markup = await lotPage.text();
  expect(markup).toContain("Localização pendente");
  expect(markup).toContain("Adicionar o link da fonte deste lote");
  expect(markup).toContain("O link da página do lote.");
  expect(markup).toContain("Pessoa sugerida:");
  expectCleanMarkup(markup);
  const groupId = groupPath.split("/").at(-1) ?? "";
  const list = await browser.get(groupPath);
  expectCleanMarkup(await list.text());
  await expect(ports.people.find("missing")).resolves.toBeNull();
  await expect(ports.groups.find(groupId)).resolves.toMatchObject({ name: "Partners" });
});

test("answers an unexpected failure with a page that says what to do", async () => {
  const ports = testPorts();
  const failing: Ports = {
    ...ports,
    groups: {
      ...ports.groups,
      forPerson: async () => {
        throw new Error("the database is down");
      },
    },
  };
  const errors: unknown[] = [];
  const original = console.error;
  console.error = (error: unknown): void => {
    errors.push(error);
  };
  try {
    const response = await client(failing).get("/groups");
    expect(response.status).toBe(HttpStatus.SERVER_ERROR);
    await expect(response.text()).resolves.toContain("Este pedido não terminou");
  } finally {
    console.error = original;
  }
  expect(errors).toHaveLength(1);
});

test("pages a long list and keeps the filters in the page links", async () => {
  const ports = testPorts();
  const browser = client(ports);
  const groupPath = await startGroup(ports);
  const owner = await ports.people.findByEmail(OWNER_EMAIL);
  if (owner == null) {
    return;
  }
  const lots = Array.from({ length: LONG_LIST_COUNT }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(ports, owner, groupPath.replace("/groups/", ""), lots, "long.csv");
  const firstPage = await browser.get(`${groupPath}?kind=apartment`);
  const firstMarkup = await firstPage.text();
  expect(firstMarkup).toContain("Página 1 de 2");
  expect(firstMarkup).toContain(`href="${groupPath}?kind=apartment&amp;page=2"`);
  const secondPage = await browser.get(`${groupPath}?kind=apartment&page=2`);
  const secondMarkup = await secondPage.text();
  expect(secondMarkup).toContain("Página 2 de 2");
  expect(secondMarkup.match(/<li class="lot">/gu)).toHaveLength(LONG_LIST_COUNT - LOTS_PER_PAGE);
  expectCleanMarkup(secondMarkup);
});
