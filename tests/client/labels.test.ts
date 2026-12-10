import { expect, test, vi } from "vitest";
import { ApiCallError, getJson, problemsOf } from "#source/client/api/transport.ts";
import {
  bidStatusLabel,
  boardColumnLabel,
  costKindLabel,
  decisionRuleLabel,
  decisionSubjectLabel,
  acceptanceLabel,
  dossierVerdictPhrase,
  groupsLead,
  bidsSubtitle,
  occupancyLabel,
  paymentLabel,
  pageTitle,
  recordFlagLabel,
  taskLine,
  propertyKindLabel,
  saleTypeLabel,
  verdictLabel,
} from "#source/client/copy.ts";
import { formatArea, formatCalendarDate } from "#source/client/format.ts";
import { FormError, formText, submittedForm } from "#source/client/forms.ts";
import { bidStatusTone, verdictTone } from "#source/client/parts/tone.ts";
import {
  nextTheme,
  saveTheme,
  shownTheme,
  showTheme,
  storedTheme,
  Theme,
} from "#source/client/theme.ts";
import { ApiProblem } from "#source/contract/api.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { CostLineKind } from "#source/domain/cost-line.ts";
import { DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { RecordFlag } from "#source/domain/record-reading.ts";
import { Acceptance, Occupancy } from "#source/domain/sale-terms.ts";
import { TaskKind } from "#source/domain/tasks.ts";
import { Verdict } from "#source/domain/verdict.ts";

const SAMPLE_AREA_IN_SQUARE_DECIMETERS = 10_000;
const TWO_GROUPS = 2;

test("names every status the screens can show", () => {
  expect(groupsLead(1)).toContain("1 grupo");
  expect(groupsLead(TWO_GROUPS)).toContain("2 grupos");
  for (const status of Object.values(BidStatus)) {
    expect(bidStatusLabel(status).length).toBeGreaterThan(0);
    expect(bidStatusTone(status).length).toBeGreaterThan(0);
  }
  for (const column of Object.values(BoardColumn)) {
    expect(boardColumnLabel(column).length).toBeGreaterThan(0);
  }
  for (const kind of Object.values(CostLineKind)) {
    expect(costKindLabel(kind).length).toBeGreaterThan(0);
  }
  for (const rule of Object.values(DecisionRule)) {
    expect(decisionRuleLabel(rule).length).toBeGreaterThan(0);
  }
  for (const subject of Object.values(DecisionSubject)) {
    expect(decisionSubjectLabel(subject).length).toBeGreaterThan(0);
  }
  for (const flag of Object.values(RecordFlag)) {
    expect(recordFlagLabel(flag).length).toBeGreaterThan(0);
  }
  for (const kind of Object.values(PropertyKind)) {
    expect(propertyKindLabel(kind).length).toBeGreaterThan(0);
  }
  for (const saleType of Object.values(SaleType)) {
    expect(saleTypeLabel(saleType).length).toBeGreaterThan(0);
  }
  for (const acceptance of Object.values(Acceptance)) {
    expect(acceptanceLabel(acceptance).length).toBeGreaterThan(0);
  }
  for (const occupancy of Object.values(Occupancy)) {
    expect(occupancyLabel(occupancy).length).toBeGreaterThan(0);
  }
  for (const kind of Object.values(TaskKind)) {
    expect(taskLine({ isCritical: true, kind, subject: "", suggestedPersonId: "p" })).toContain(
      "crítica",
    );
    expect(
      taskLine({ isCritical: false, kind, subject: "texto", suggestedPersonId: "p" }),
    ).toContain("texto");
  }
  for (const method of Object.values(PaymentMethod)) {
    expect(paymentLabel(method).length).toBeGreaterThan(0);
  }
  expect(bidsSubtitle(0, 0)).toContain("registros");
  expect(dossierVerdictPhrase("R$ 1", "10%", "20%", true)).toContain("acima");
  expect(dossierVerdictPhrase("R$ 1", "10%", "20%", false)).toContain("abaixo");
  for (const verdict of Object.values(Verdict)) {
    expect(verdictLabel(verdict).length).toBeGreaterThan(0);
    expect(verdictTone(verdict).length).toBeGreaterThan(0);
  }
  expect(pageTitle("Lotes")).toContain("Lotes");
  expect(formatArea(null)).toBe("");
  expect(formatArea(SAMPLE_AREA_IN_SQUARE_DECIMETERS)).toContain("100");
});

test("keeps the chosen theme and reads a form field", () => {
  showTheme(Theme.DARK);
  expect(shownTheme()).toBe(Theme.DARK);
  expect(saveTheme(Theme.LIGHT)).toBe(true);
  expect(storedTheme()).toBe(Theme.LIGHT);
  expect(nextTheme(Theme.LIGHT)).toBe(Theme.SYSTEM);
  expect(nextTheme(Theme.SYSTEM)).toBe(Theme.DARK);
  expect(nextTheme(Theme.DARK)).toBe(Theme.LIGHT);
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.name = "name";
  input.value = "Casa";
  form.append(input);
  const event = new SubmitEvent("submit", { cancelable: true });
  Object.defineProperty(event, "currentTarget", { value: form });
  expect(formText(submittedForm(event), "name")).toBe("Casa");
  expect(formText(new FormData(), "missing")).toBe("");
  expect(new FormError(["name"]).problems).toEqual(["name"]);
  expect(formatCalendarDate("2026-01-02").length).toBeGreaterThan(0);
});

test("turns a failed response into problems", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: ["name"] }, { status: 400 })),
  );
  const error = await getJson("/api/groups").then(
    () => null,
    (error_: unknown) => error_,
  );
  expect(error).toBeInstanceOf(ApiCallError);
  expect(problemsOf(error)).toEqual(["name"]);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json("nope", { status: 500 })),
  );
  await expect(getJson("/api/groups")).rejects.toBeInstanceOf(ApiCallError);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("offline");
    }),
  );
  await expect(getJson("/api/groups")).rejects.toBeInstanceOf(ApiCallError);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 401 })),
  );
  await expect(getJson("/api/groups")).rejects.toBeInstanceOf(ApiCallError);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("nope", { status: 500 })),
  );
  await expect(getJson("/api/groups")).rejects.toBeInstanceOf(ApiCallError);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ problems: [] }, { status: 400 })),
  );
  await expect(getJson("/api/groups")).rejects.toBeInstanceOf(ApiCallError);
  expect(problemsOf(new Error("other"))).toEqual([ApiProblem.FAILED]);
});
