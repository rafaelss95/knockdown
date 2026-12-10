import { fireEvent, render, screen } from "@solidjs/testing-library";
import { expect, test, vi } from "vitest";
import type { LotPageView } from "#source/contract/api.ts";
import { copy, debtPeriodLabel, problemTexts } from "#source/client/copy.ts";
import { DebtsPanel } from "#source/client/parts/debts.tsx";
import { DebtKind, DebtPayer, DebtPeriod, DebtStatus } from "#source/domain/debt.ts";
import { SaleType } from "#source/domain/diligence.ts";

const ACQUISITION_YEAR = 2024;
const AFTER_YEAR = 2025;
const BAD_YEAR = "ano";
const BEFORE_YEAR = 2020;
const PRINCIPAL = "10,00";
const RECORDED_VIEWS = 2;

test("lists debts by period and records a new one", async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      calls.push(input);
      return Response.json(page());
    }),
  );
  const onView = vi.fn<(view: LotPageView) => void>();
  render(() => <DebtsPanel onView={onView} view={page()} />);
  expect(screen.getByText(debtPeriodLabel(DebtPeriod.BEFORE_ACQUISITION))).toBeVisible();
  expect(screen.getByText(debtPeriodLabel(DebtPeriod.ACQUISITION_YEAR))).toBeVisible();
  expect(screen.getByText(debtPeriodLabel(DebtPeriod.AFTER_ACQUISITION))).toBeVisible();
  expect(screen.getByText(debtPeriodLabel(DebtPeriod.WITHOUT_YEAR))).toBeVisible();
  expect(screen.getAllByText(/alta/).length).toBeGreaterThan(0);
  const remove = screen.getAllByRole("button", { name: copy.remove })[0];
  if (remove != null) {
    fireEvent.click(remove);
  }
  await vi.waitFor(() => expect(onView.mock.calls.length).toBe(1));
  expect(calls.some((url) => url.endsWith("/debts/debt-buyer/remove"))).toBe(true);
  fireEvent.click(screen.getByText(copy.addDebt));
  const form = screen.getByRole("button", { name: copy.recordDebt }).closest("form");
  if (!(form instanceof HTMLFormElement)) {
    throw new TypeError("missing debt form");
  }
  fireEvent.submit(form);
  await expect(screen.findByText(problemTexts["debt-amounts"] ?? "")).resolves.toBeVisible();
  fireEvent.input(screen.getByLabelText(copy.principal), { target: { value: PRINCIPAL } });
  fireEvent.input(screen.getByLabelText(copy.debtYear), { target: { value: BAD_YEAR } });
  fireEvent.submit(form);
  await expect(screen.findByText(problemTexts["debt-year"] ?? "")).resolves.toBeVisible();
  fireEvent.input(screen.getByLabelText(copy.debtYear), { target: { value: "" } });
  fireEvent.input(screen.getByLabelText(copy.referenceDate), { target: { value: "2026-03-01" } });
  fireEvent.input(screen.getByLabelText(copy.source), { target: { value: "edital" } });
  fireEvent.submit(form);
  await vi.waitFor(() => expect(onView.mock.calls.length).toBe(RECORDED_VIEWS));
  expect(calls.some((url) => url.endsWith("/debts"))).toBe(true);
});

test("shows an empty list and rejects an unknown kind", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(page())),
  );
  render(() => <DebtsPanel onView={vi.fn<(view: LotPageView) => void>()} view={emptyPage()} />);
  expect(screen.getByText(copy.emptyDebts)).toBeVisible();
  fireEvent.click(screen.getByText(copy.addDebt));
  const kind = screen.getByLabelText(copy.debtKind);
  if (kind instanceof HTMLSelectElement) {
    kind.append(new Option("nope", "nope"));
  }
  fireEvent.change(kind, { target: { value: "nope" } });
  fireEvent.input(screen.getByLabelText(copy.principal), { target: { value: PRINCIPAL } });
  const form = kind.closest("form");
  if (form != null) {
    fireEvent.submit(form);
  }
  await expect(screen.findByText(problemTexts.debt ?? "")).resolves.toBeVisible();
});

test("groups every debt when the acquisition year is missing", () => {
  render(() => (
    <DebtsPanel onView={vi.fn<(view: LotPageView) => void>()} view={pageWithoutYear()} />
  ));
  expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  expect(screen.getAllByText(/IPTU/).length).toBeGreaterThan(0);
});

function page(): LotPageView {
  return {
    acquisitionYear: ACQUISITION_YEAR,
    analysis: {
      debtLine: { amountInCents: 1000 },
      debts: [
        entry("debt-buyer", DebtPayer.BUYER, DebtKind.MUNICIPAL_PROPERTY_TAX, BEFORE_YEAR),
        entry("debt-seller", DebtPayer.SELLER, DebtKind.CONDOMINIUM, ACQUISITION_YEAR),
        entry("debt-price", DebtPayer.SALE_PROCEEDS, DebtKind.OTHER, AFTER_YEAR),
        entry("debt-open", DebtPayer.SELLER, DebtKind.LAUDEMIUM, null),
      ],
    },
    opportunity: { id: "lot-1", lot: { saleType: SaleType.JUDICIAL } },
  } as unknown as LotPageView;
}

function emptyPage(): LotPageView {
  return {
    acquisitionYear: null,
    analysis: { debts: [] },
    opportunity: { id: "lot-1", lot: { saleType: null } },
  } as unknown as LotPageView;
}

function pageWithoutYear(): LotPageView {
  return {
    acquisitionYear: null,
    analysis: {
      debts: [entry("debt-1", DebtPayer.SELLER, DebtKind.MUNICIPAL_PROPERTY_TAX, ACQUISITION_YEAR)],
    },
    opportunity: { id: "lot-1", lot: { saleType: null } },
  } as unknown as LotPageView;
}

function entry(id: string, payer: DebtPayer, kind: DebtKind, year: number | null): unknown {
  return {
    debt: {
      description: "IPTU",
      fineInCents: 0,
      interestInCents: 0,
      kind,
      payer,
      principalInCents: 1000,
      referenceDate: "2026-03-01",
      source: "edital",
      status: DebtStatus.OPEN,
      year,
    },
    id,
  };
}
