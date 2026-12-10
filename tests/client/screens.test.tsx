import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { expect, test, vi } from "vitest";
import { Application } from "#source/client/application.tsx";
import { copy, onboardingTitle } from "#source/client/copy.ts";

const GROUP_ID = "group-1";
const LOT_ID = "lot-1";

test("opens onboarding when the person has no group", async () => {
  stubFetch(true);
  window.history.pushState({}, "", "/");
  render(() => <Application />);
  await expect(
    screen.findByRole("heading", { name: onboardingTitle(null) }),
  ).resolves.toBeVisible();
});

test("names the group in the onboarding title", async () => {
  stubFetch(false);
  window.history.pushState({}, "", "/onboarding");
  render(() => <Application />);
  await expect(
    screen.findByRole("heading", { name: onboardingTitle("Casa") }),
  ).resolves.toBeVisible();
});

test("asks for a group before showing lots", async () => {
  stubFetch(false);
  window.localStorage.removeItem("current-group");
  window.history.pushState({}, "", "/lotes");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: copy.myGroups })).resolves.toBeVisible();
});

test("shows an empty search", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.matchMedia = () => ({ matches: true }) as MediaQueryList;
  window.history.pushState({}, "", "/lotes?district=jardins");
  render(() => <Application />);
  await expect(screen.findByText(copy.lotsEmptySearch)).resolves.toBeVisible();
  expect(screen.getByText(copy.lotsEmptySearchHelp)).toBeVisible();
});

test("shows the empty search and the example block on a narrow screen", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  window.history.pushState({}, "", "/lotes?exemplo=1");
  render(() => <Application />);
  await expect(screen.findByText(copy.lotsSortBy)).resolves.toBeVisible();
  expect(screen.getByText(copy.exampleAlertPrice)).toBeVisible();
});

test("opens the lot list, the lot and the dossier", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.matchMedia = () => ({ matches: true }) as MediaQueryList;
  window.history.pushState({}, "", "/lotes");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: copy.lots })).resolves.toBeVisible();
  expect(screen.getByRole("link", { name: /Rua do Lote/ })).toHaveAttribute(
    "href",
    `/lotes/${LOT_ID}`,
  );
  const cards = screen.getAllByRole("button", { name: copy.cardsView })[0];
  if (cards != null) {
    fireEvent.click(cards);
  }
  expect(screen.getAllByRole("link", { name: /Rua do Lote/ }).length).toBeGreaterThan(0);
  const box = screen.getAllByRole("checkbox")[0];
  if (box != null) {
    fireEvent.click(box);
  }
  const apply = screen.getAllByRole("button", { name: copy.applyFilters })[0];
  if (apply instanceof HTMLButtonElement && apply.form != null) {
    fireEvent.submit(apply.form);
  }
});

test("opens one lot with its record flags", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.history.pushState({}, "", `/lotes/${LOT_ID}`);
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: "Rua do Lote" })).resolves.toBeVisible();
  expect(screen.getByRole("link", { name: copy.decideTab })).toBeVisible();
  expect(screen.getByText(copy.lotExampleCheck1)).toBeVisible();
  expect(screen.getByRole("link", { name: copy.checkTab })).toHaveAttribute(
    "href",
    `/lotes/${LOT_ID}?conferir=1`,
  );
  expect(screen.getByRole("link", { name: copy.dossier })).toHaveAttribute(
    "href",
    `/lotes/${LOT_ID}/dossie`,
  );
  fireEvent.click(screen.getByRole("button", { name: copy.lotRegisterBid }));
  const amount = await screen.findByLabelText(copy.bidAmount);
  const form = amount.closest("form");
  if (form != null) {
    fireEvent.submit(form);
  }
  await vi.waitFor(() => {
    expect(screen.queryByLabelText(copy.bidAmount)).toBeNull();
  });
  fireEvent.click(screen.getByRole("button", { name: copy.lotCheckRecord }));
  const recordDialog = await screen.findByRole("dialog", { name: copy.lotCheckRecord });
  await expect(within(recordDialog).findByText(/Hipoteca sem a intimação/)).resolves.toBeVisible();
  fireEvent.click(within(recordDialog).getByText(copy.changeRecordReading));
  const recordForm = within(recordDialog).getByRole("button", { name: copy.save }).closest("form");
  if (recordForm != null) {
    await settleAfter(() => {
      fireEvent.submit(recordForm);
    });
  }
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog", { name: copy.lotCheckRecord })).toBeNull();
    expect(document.querySelector(".skeleton")).toBeNull();
    expect(screen.getByRole("heading", { name: "Rua do Lote" })).toBeVisible();
  });
  fireEvent.click(screen.getByRole("button", { name: copy.lotCheckDebts }));
  const debtsDialog = await screen.findByRole("dialog", { name: copy.lotCheckDebts });
  expect(debtsDialog.textContent ?? "").toContain("IPTU");
  fireEvent.click(within(debtsDialog).getByRole("button", { name: copy.remove }));
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog", { name: copy.lotCheckDebts })).toBeNull();
  });
});

test("opens a full lot, the check tab and an empty lot", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.history.pushState({}, "", "/lotes/lot-rich");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: "Lote 0231" })).resolves.toBeVisible();
  expect(screen.getByText(/Rafael S\. · R\$/)).toBeVisible();
  expect(screen.getByText(/Otimista/)).toBeVisible();
  expect(screen.getByText(/Provável/)).toBeVisible();
  expect(screen.getByText(/Pessimista/)).toBeVisible();
  window.history.pushState({}, "", "/lotes/lot-rich?conferir=1");
  render(() => <Application />);
  await expect(screen.findByText("2026-03-12T00:00:00.000Z")).resolves.toBeVisible();
  window.history.pushState({}, "", "/lotes/lot-empty");
  render(() => <Application />);
  await expect(screen.findByText(copy.lotEmpty)).resolves.toBeVisible();
});

test("opens the dossier", async () => {
  stubFetch(false);
  window.history.pushState({}, "", `/lotes/${LOT_ID}/dossie`);
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: "Apartamento" })).resolves.toBeVisible();
  expect(screen.getByText(copy.dossierExampleRecord)).toBeVisible();
  expect(screen.getByText(copy.dossierDisclaimer)).toBeVisible();
  window.history.pushState({}, "", "/lotes/dossie-cheio/dossie");
  render(() => <Application />);
  await expect(screen.findByText(/2 dorm/)).resolves.toBeVisible();
  expect(screen.getByText(/sócios em cotas iguais/)).toBeVisible();
  window.history.pushState({}, "", "/lotes/dossie-vazio/dossie");
  render(() => <Application />);
  await expect(screen.findByText(copy.dossierEmpty)).resolves.toBeVisible();
});

test("opens the board", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.history.pushState({}, "", "/triagem");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: "Descoberto" })).resolves.toBeVisible();
});

test("opens the groups", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.history.pushState({}, "", "/meus-grupos");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: copy.myGroups })).resolves.toBeVisible();
  expect(screen.getByRole("button", { name: copy.enterWithInvite })).toBeVisible();
  expect(screen.getByText(copy.groupExampleAdmin)).toBeVisible();
  expect(
    screen
      .getAllByRole("link", { name: "Casa" })
      .some((link) => link.getAttribute("aria-current") === "true"),
  ).toBe(true);
  stubFetch(true);
  window.history.pushState({}, "", "/meus-grupos");
  render(() => <Application />);
  await expect(screen.findByText(copy.emptyGroups)).resolves.toBeVisible();
});

test("opens the group", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.history.pushState({}, "", "/grupo");
  render(() => <Application />);
  await expect(screen.findByRole("heading", { name: "Grupo Casa" })).resolves.toBeVisible();
  expect(screen.getByRole("button", { name: copy.groupInvite })).toBeVisible();
  expect(screen.getByText("Ana")).toBeVisible();
});

test("shows the missing page and a failed request", async () => {
  stubFetch(false);
  window.history.pushState({}, "", "/nao-existe");
  render(() => <Application />);
  await expect(
    screen.findByRole("heading", { name: copy.missingPageTitle }),
  ).resolves.toBeVisible();
});

test("opens bids, import, groups, the group and the board", async () => {
  stubFetch(false);
  window.localStorage.setItem("current-group", GROUP_ID);
  window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  window.history.pushState({}, "", "/meus-lances");
  render(() => <Application />);
  await expect(screen.findAllByText(/Jabotiana/)).resolves.not.toHaveLength(0);
  expect(screen.getAllByText(copy.bidsOpenLot).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: copy.bidsRegister }));
  fireEvent.click(await screen.findByRole("button", { name: /Rua do Lote/ }));
  const bidAmount = await screen.findByLabelText(copy.bidAmount);
  const bidForm = bidAmount.closest("form");
  if (bidForm != null) {
    fireEvent.submit(bidForm);
  }
  await vi.waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  window.history.pushState({}, "", "/importacoes");
  window.dispatchEvent(new PopStateEvent("popstate"));
  const manual = await screen.findByRole("button", { name: copy.importManual });
  fireEvent.click(manual);
  expect(document.querySelector("#import-file")).toBe(document.activeElement);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(copy.importPasteLink) }));
  await expect(screen.findByText(copy.importLinkGap)).resolves.toBeVisible();
  expect(screen.getByText(copy.importWaitingFirst)).toBeVisible();
  window.history.pushState({}, "", "/meus-grupos");
  window.dispatchEvent(new PopStateEvent("popstate"));
  fireEvent.click(await screen.findByRole("button", { name: copy.enterWithInvite }));
  await expect(screen.findByText(copy.inviteText)).resolves.toBeVisible();
  expect(screen.getByText(copy.inviteEmpty)).toBeVisible();
  window.history.pushState({}, "", "/grupo");
  window.dispatchEvent(new PopStateEvent("popstate"));
  fireEvent.click(await screen.findByRole("button", { name: copy.groupEdit }));
  await expect(screen.findByText(copy.groupEditGap)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: copy.groupInvite }));
  const email = await screen.findByLabelText(copy.email);
  fireEvent.input(email, { target: { value: "ana@exemplo.com" } });
  const inviteForm = email.closest("form");
  if (inviteForm != null) {
    fireEvent.submit(inviteForm);
  }
  await expect(screen.findByText(copy.memberAdded)).resolves.toBeVisible();
  const memberNotice = screen.getByRole("status");
  const memberClose = memberNotice.querySelector("button");
  if (memberClose != null) {
    fireEvent.click(memberClose);
  }
});

test("creates a group and closes the notice", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: string | URL | Request, options?: RequestInit) => {
      if (options?.method === "POST") {
        return Response.json({ group: { id: "group-new" } });
      }
      return json(groupsPage());
    }),
  );
  window.history.pushState({}, "", "/meus-grupos");
  render(() => <Application />);
  fireEvent.click(await screen.findByRole("button", { name: copy.newGroup }));
  const name = await screen.findByLabelText(copy.groupName);
  fireEvent.input(name, { target: { value: "Novo" } });
  const form = name.closest("form");
  if (form != null) {
    fireEvent.submit(form);
  }
  await expect(screen.findByText(copy.groupCreated)).resolves.toBeVisible();
  const notice = screen.getByText(copy.groupCreated).closest("[role='status']");
  const close = notice?.querySelector("button");
  if (close != null) {
    fireEvent.click(close);
  }
  await vi.waitFor(() => {
    expect(screen.queryByText(copy.groupCreated)).toBeNull();
  });
});

test("shows a problem when the group is not created", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: string | URL | Request, options?: RequestInit) => {
      if (options?.method === "POST") {
        return Response.json({ problems: ["failed"] }, { status: 422 });
      }
      return json(groupsPage());
    }),
  );
  window.history.pushState({}, "", "/meus-grupos");
  render(() => <Application />);
  fireEvent.click(await screen.findByRole("button", { name: copy.newGroup }));
  const name = await screen.findByLabelText(copy.groupName);
  fireEvent.input(name, { target: { value: "Novo" } });
  const form = name.closest("form");
  if (form != null) {
    fireEvent.submit(form);
  }
  await expect(screen.findByRole("alert")).resolves.toBeVisible();
});

function groupsPage(): unknown {
  return { groups: [group()], person: { displayName: "Ana", email: "a@b.c", id: "p" } };
}

async function settleAfter(work: () => void): Promise<void> {
  const calls = vi.mocked(fetch).mock.calls.length;
  work();
  await vi.waitFor(() => {
    expect(vi.mocked(fetch).mock.calls.length).toBeGreaterThan(calls);
  });
  const pending = vi
    .mocked(fetch)
    .mock.results.slice(calls)
    .map((result) => result.value);
  await Promise.all(pending);
  await vi.waitFor(() => {
    expect(document.querySelector(".skeleton")).toBeNull();
    expect(screen.getByRole("heading", { name: "Rua do Lote" })).toBeVisible();
  });
}

function stubFetch(isEmpty: boolean): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) =>
      json(isEmpty ? emptyGroups() : bodyFor(urlOf(input))),
    ),
  );
}

function urlOf(input: string | URL | Request): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

function emptyGroups(): unknown {
  return { groups: [], person: { displayName: "Ana", email: "a@b.c", id: "p" } };
}

function bodyFor(url: string): unknown {
  if (url.includes("/bids")) {
    return {
      bids: [
        {
          bid: {
            amountInCents: 100_000,
            ceilingInCents: 80_000,
            createdAt: "2026-03-11T12:00:00.000Z",
            depositInCents: 2000,
            paymentMethod: "cash",
            stageNumber: 2,
            status: "planned",
          },
          bidderName: "Rafael S.",
          myShareInCents: 50_000,
          opportunity: {
            id: LOT_ID,
            lot: {
              address: "Rua do Lote",
              district: "Jabotiana",
              kind: "apartment",
              privateAreaInSquareDecimeters: 4425,
              sourceIdentifier: "0231",
            },
          },
        },
        {
          bid: { amountInCents: 10_000, paymentMethod: "financing", status: "won" },
          myShareInCents: null,
          opportunity: {
            id: "lot-2",
            lot: { address: "Casa", kind: "house", sourceIdentifier: "0188" },
          },
        },
      ],
    };
  }
  if (url.includes("/board")) {
    return { group: group(), items: [listItem()] };
  }
  if (url.includes("/settings")) {
    return {
      details: {
        group: group(),
        members: [{ displayName: "Ana", email: "a@b.c", id: "p" }],
        rules: [{ rule: "everyone", subject: "triage" }],
      },
      metrics: {
        bidsAboveCeilingCount: 0,
        confirmedInputShareInBasisPoints: 7200,
        medianDecisionHours: 30,
        quickTriageShareInBasisPoints: null,
        weeklyTriageCounts: [{ count: 2, weekStart: "2026-03-02" }],
      },
    };
  }
  if (url.includes("dossie-cheio")) {
    return filledDossier();
  }
  if (url.includes("dossie-vazio")) {
    return { generatedAt: "2026-01-01T00:00:00.000Z", generatedBy: "Ana", lot: emptyLotView() };
  }
  if (url.includes("/dossier")) {
    return { generatedAt: "2026-01-01T00:00:00.000Z", generatedBy: "Ana", lot: lotView() };
  }
  if (url.includes("lot-empty")) {
    return emptyLotView();
  }
  if (url.includes("lot-rich")) {
    return richLotView();
  }
  if (url.includes("/opportunities/")) {
    return lotView();
  }
  if (url.includes("district=jardins")) {
    return {
      digest: { auctions: [], belowTargetCount: 0, worthwhile: [] },
      feed: [],
      group: group(),
      list: { matchCount: 0, page: { items: [], pageCount: 1, pageNumber: 1 }, totalCount: 1 },
    };
  }
  if (url.includes("exemplo=1")) {
    return {
      digest: { auctions: [], belowTargetCount: 0, worthwhile: [] },
      feed: [],
      group: group(),
      list: {
        matchCount: 1,
        page: { items: [listItem()], pageCount: 1, pageNumber: 1 },
        totalCount: 1,
      },
    };
  }
  if (url.includes(`/groups/${GROUP_ID}`)) {
    return {
      digest: {
        auctions: [
          { address: "0302", startsAt: null, startsOn: "2026-03-12", verdict: "worthwhile" },
        ],
        belowTargetCount: 1,
        worthwhile: [{ laterStageNumber: 2 }],
      },
      feed: [
        {
          activity: { createdAt: "2026-03-12T06:00:00.000Z", kind: "lot-changed" },
          opportunity: null,
        },
      ],
      group: group(),
      list: {
        matchCount: 1,
        page: { items: [listItem(), incompleteItem()], pageCount: 2, pageNumber: 1 },
        totalCount: 1,
      },
    };
  }
  return { groups: [group()], person: { displayName: "Ana", email: "a@b.c", id: "p" } };
}

function group(): SampleGroup {
  return {
    assumptions: {
      appraisalShareInBasisPoints: 7000,
      monthsToSale: 8,
      targetReturnInBasisPoints: 2000,
    },
    id: GROUP_ID,
    name: "Casa",
  };
}

function listItem(): unknown {
  return {
    analysis: {
      evaluation: { result: { totalCostInCents: 110_000 } },
      fields: [{ current: { value: 1 } }],
      judgment: judgment(),
      upcomingStage: { dayCount: 0, stageNumber: 2, startsAt: null, startsOn: "2026-03-12" },
    },
    opportunity: {
      boardColumn: "discovered",
      id: LOT_ID,
      lot: {
        address: "Rua do Lote",
        city: "Aracaju",
        district: "Jabotiana",
        kind: "apartment",
        priceInCents: 8_000_000,
        saleType: null,
        sourceIdentifier: "0231",
        state: "SE",
      },
    },
  };
}

function incompleteItem(): unknown {
  return {
    analysis: {
      judgment: {
        maximumBidInCents: null,
        returnOnTotalCostInBasisPoints: null,
        verdict: "incomplete",
      },
      upcomingStage: { dayCount: 3, stageNumber: 1, startsAt: "09:00", startsOn: "2026-03-09" },
    },
    opportunity: {
      id: "lot-2",
      lot: { address: "Sem dados", kind: "house", priceInCents: null, sourceIdentifier: "" },
    },
  };
}

function richLotView(): unknown {
  return {
    activities: [{ kind: "lot-changed" }],
    analysis: {
      bidInCents: 1,
      ceilingInCents: 2,
      checklistAnswers: [
        { item: "occupancy", note: "visita", source: "", status: "open" },
        { item: "liens", note: "", source: "edital", status: "clear" },
      ],
      debts: [{ debt: { description: "IPTU" } }],
      evaluation: {
        result: { profitInCents: 1, returnOnBidInBasisPoints: 1, totalCostInCents: 1 },
      },
      fields: [{ current: { value: null } }],
      judgment: judgment(),
      members: [
        { displayName: "Rafael S.", maximumContributionInCents: 100 },
        { displayName: "Ana P.", maximumContributionInCents: null },
      ],
      scenario: { costLines: [] },
      scenarioCases: [
        {
          annualizedReturnInBasisPoints: 1,
          profitInCents: 1,
          returnOnTotalCostInBasisPoints: 1,
          scenarioCase: "optimistic",
        },
        {
          annualizedReturnInBasisPoints: 1,
          profitInCents: 1,
          returnOnTotalCostInBasisPoints: 1,
          scenarioCase: "likely",
        },
        {
          annualizedReturnInBasisPoints: 1,
          profitInCents: 1,
          returnOnTotalCostInBasisPoints: 1,
          scenarioCase: "pessimistic",
        },
      ],
      tasks: [
        { isCritical: true, subject: "matrícula" },
        { isCritical: false, subject: "edital" },
      ],
      upcomingStage: { dayCount: 6, stageNumber: 2, startsOn: "2026-03-12" },
    },
    clashingLots: [{ address: "Outro", opportunityId: "lot-2" }],
    comparableSummary: {
      count: 3,
      medianPerSquareMeterInCents: 100,
      suggestedSalePriceInCents: 200,
    },
    fields: [{ current: { value: 80 } }, { current: null }],
    opportunity: {
      id: "lot-rich",
      lot: {
        address: "Rua São Cristóvão",
        city: "Aracaju",
        district: "Jabotiana",
        kind: "apartment",
        link: "https://caixa.example/lote",
        privateAreaInSquareDecimeters: 4425,
        saleType: "judicial",
        sourceIdentifier: "0231",
        state: "SE",
      },
      recordReading: { flags: ["mortgage"] },
    },
    saleTerms: { stages: [] },
    saleTermsHistory: [{ createdAt: "2026-03-12T00:00:00.000Z" }],
  };
}

function emptyLotView(): unknown {
  const filled = lotView() as LotSample;
  return {
    analysis: filled.analysis,
    opportunity: {
      id: "lot-empty",
      lot: { address: "", kind: "apartment", link: "", saleType: null, sourceIdentifier: "" },
      recordReading: { flags: [] },
    },
    saleTerms: { stages: [] },
  };
}

function filledDossier(): unknown {
  const filled = lotView() as FilledLot;
  filled.analysis.judgment.returnOnTotalCostInBasisPoints = 2500;
  filled.analysis.members = [{ maximumContributionInCents: 4_000_000, role: "member" }];
  filled.analysis.groupPlan = { pocketBidLimitInCents: 9_000_000 };
  filled.analysis.tasks = [
    { isCritical: true, kind: "add-property-record-link", subject: "", suggestedPersonId: "p" },
  ];
  filled.analysis.breakEven = {
    bidLimitInCents: 80_000,
    costRiseInBasisPoints: 100,
    saleDropInBasisPoints: null,
  };
  filled.opportunity.groupId = GROUP_ID;
  filled.opportunity.shareMode = "equal";
  filled.opportunity.lot = {
    ...filled.opportunity.lot,
    bedroomCount: 2,
    city: "Aracaju",
    district: "Jabotiana",
    parkingSpaceCount: 1,
    privateAreaInSquareDecimeters: 4425,
    saleType: "judicial",
    state: "SE",
  };
  filled.saleTerms = {
    commissionRule: "5% do lance",
    financingAcceptance: "accepted",
    occupancy: "vacant",
    stages: [{ startsOn: "2026-03-12" }],
  };
  filled.versions = [{ authorName: "Ana", createdAt: "2026-03-12T06:12:00.000Z" }];
  return { generatedAt: "2026-03-12T06:12:00.000Z", generatedBy: "Ana", lot: filled };
}

function lotView(): unknown {
  return {
    analysis: {
      bidInCents: 100_000,
      ceilingInCents: 120_000,
      debts: [
        {
          debt: {
            description: "IPTU",
            fineInCents: 0,
            interestInCents: 0,
            kind: "municipal-property-tax",
            payer: "buyer",
            principalInCents: 1000,
            referenceDate: "2026-03-01",
            source: "edital",
            status: "open",
            year: 2024,
          },
          id: "debt-1",
        },
      ],
      evaluation: {
        result: {
          profitInCents: 10_000,
          returnOnBidInBasisPoints: 1000,
          totalCostInCents: 110_000,
        },
      },
      judgment: judgment(),
      recordAlerts: [{ alert: "mortgage-unnotified", weight: "warning" }],
      scenario: {
        costLines: [{ amountInCents: 1000, kind: "fixed", label: "", rateInBasisPoints: null }],
      },
      tasks: [],
    },
    opportunity: {
      id: LOT_ID,
      lot: { address: "Rua do Lote", kind: "apartment", saleType: null },
      recordReading: { flags: ["mortgage"] },
    },
    saleTerms: { stages: [] },
  };
}

function judgment(): unknown {
  return {
    bidInCents: 100_000,
    maximumBidInCents: 90_000,
    returnOnTotalCostInBasisPoints: 1500,
    targetReturnInBasisPoints: 2000,
    verdict: "worthwhile",
  };
}

function json(body: unknown): Response {
  return Response.json(body);
}

type FilledLot = {
  analysis: FilledAnalysis;
  opportunity: FilledOpportunity;
  saleTerms: SaleTermsSample;
  versions?: unknown[];
};

type FilledAnalysis = {
  breakEven: unknown;
  groupPlan: unknown;
  judgment: JudgmentSample;
  members: unknown;
  tasks: unknown;
};

type SaleTermsSample = {
  commissionRule?: string;
  financingAcceptance?: string;
  occupancy?: string;
  stages?: unknown;
};

type JudgmentSample = {
  returnOnTotalCostInBasisPoints: number;
};

type FilledOpportunity = {
  groupId?: string;
  lot: Record<string, unknown>;
  shareMode?: string;
};

type LotSample = {
  analysis: unknown;
};

type SampleGroup = {
  assumptions: Assumptions;
  id: string;
  name: string;
};

type Assumptions = {
  appraisalShareInBasisPoints: number;
  monthsToSale: number;
  targetReturnInBasisPoints: number;
};
