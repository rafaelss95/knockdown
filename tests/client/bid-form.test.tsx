import { fireEvent, render, screen } from "@solidjs/testing-library";
import { expect, test, vi } from "vitest";
import type { LotPageView } from "#source/contract/api.ts";
import { copy, problemTexts } from "#source/client/copy.ts";
import { BidForm } from "#source/client/parts/bid-form.tsx";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";

test("saves a planned bid and confirms a placed bid", async () => {
  const calls: RecordedCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, options?: RequestInit) => {
      calls.push({
        body: options?.body?.toString() ?? "",
        method: options?.method ?? "GET",
        url: input,
      });
      return json(page());
    }),
  );
  const onSaved = vi.fn<() => void>();
  render(() => <BidForm onSaved={onSaved} opportunityId="lot-1" view={page()} />);
  fireEvent.input(screen.getByLabelText(copy.bidAmount), { target: { value: "1.250,50" } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await vi.waitFor(() => expect(onSaved.mock.calls.length).toBe(1));
  expect(calls.some((call) => call.method === "POST" && call.body.includes('"planned"'))).toBe(
    true,
  );
  onSaved.mockClear();
  fireEvent.change(screen.getByLabelText(copy.bidStatus), { target: { value: BidStatus.PLACED } });
  fireEvent.input(screen.getByLabelText(copy.deposit), { target: { value: "10,00" } });
  fireEvent.change(screen.getByLabelText(copy.paymentMethod), {
    target: { value: PaymentMethod.CASH },
  });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByRole("heading", { name: copy.confirmBid })).resolves.toBeVisible();
  expect(screen.getByText(copy.profit)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: copy.cancelBid }));
  await vi.waitFor(() => expect(screen.getByLabelText(copy.bidAmount)).toBeVisible());
  fireEvent.change(screen.getByLabelText(copy.bidStatus), { target: { value: BidStatus.PLACED } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await screen.findByRole("heading", { name: copy.confirmBid });
  fireEvent.click(screen.getByRole("button", { name: copy.confirmBid }));
  await vi.waitFor(() => expect(onSaved.mock.calls.length).toBe(1));
  expect(calls.some((call) => call.body.includes('"isConfirmed":true'))).toBe(true);
});

test("rejects a stage that is not a number and a refused confirmation", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, options?: RequestInit) => {
      if (options?.method === "POST") {
        return Response.json({ problems: ["bid-confirmation"] }, { status: 422 });
      }
      return json(simulatedPage());
    }),
  );
  render(() => <BidForm onSaved={vi.fn<() => void>()} opportunityId="lot-1" view={page()} />);
  const stage = screen.getByLabelText(copy.auctionStage);
  if (stage instanceof HTMLSelectElement) {
    stage.append(new Option("nope", "nope"));
  }
  fireEvent.change(stage, { target: { value: "nope" } });
  fireEvent.input(screen.getByLabelText(copy.bidAmount), { target: { value: "-10,00" } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByText(problemTexts["bid-stage"] ?? "")).resolves.toBeVisible();
  fireEvent.change(stage, { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText(copy.bidStatus), { target: { value: BidStatus.PLACED } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByText("Praça 1")).resolves.toBeVisible();
  await expect(screen.findByText("R$ 20,00")).resolves.toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: copy.confirmBid }));
  await expect(screen.findByText(problemTexts["bid-confirmation"] ?? "")).resolves.toBeVisible();
});

test("shows form and request problems", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: ["bid-confirmation"] }, { status: 422 })),
  );
  render(() => <BidForm onSaved={vi.fn<() => void>()} opportunityId="lot-1" view={page()} />);
  fireEvent.input(screen.getByLabelText(copy.bidAmount), { target: { value: "nope" } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByText(problemTexts["bid"] ?? "")).resolves.toBeVisible();
  fireEvent.input(screen.getByLabelText(copy.bidAmount), { target: { value: "10,00" } });
  fireEvent.input(screen.getByLabelText(copy.deposit), { target: { value: "nope" } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByText(problemTexts["bid-deposit"] ?? "")).resolves.toBeVisible();
  fireEvent.input(screen.getByLabelText(copy.deposit), { target: { value: "" } });
  fireEvent.change(screen.getByLabelText(copy.bidStatus), { target: { value: BidStatus.PLACED } });
  fireEvent.click(screen.getByRole("button", { name: copy.recordBid }));
  await expect(screen.findByText(problemTexts["bid-confirmation"] ?? "")).resolves.toBeVisible();
});

type RecordedCall = {
  body: string;
  method: string;
  url: string;
};

function page(): LotPageView {
  return {
    analysis: {
      bidInCents: 10_000,
      ceilingInCents: null,
      evaluation: { result: null },
      upcomingStage: null,
    },
    opportunity: { id: "lot-1" },
    saleTerms: { stages: [] },
  } as unknown as LotPageView;
}

function simulatedPage(): LotPageView {
  return {
    analysis: {
      bidInCents: 10_000,
      ceilingInCents: 90_000,
      evaluation: { result: { profitInCents: 2000 } },
      groupPlan: { pocketBidLimitInCents: 8000 },
      upcomingStage: null,
    },
    opportunity: { id: "lot-1" },
    saleTerms: { stages: [] },
  } as unknown as LotPageView;
}

function json(body: unknown): Response {
  return Response.json(body);
}
