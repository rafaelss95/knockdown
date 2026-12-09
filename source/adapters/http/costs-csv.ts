import type { LotView } from "#source/application/scenario-editing.ts";
import type { CostLine } from "#source/domain/cost-line.ts";
import { csvResponse } from "#source/adapters/http/responses.ts";

const formulaStarts = ["\t", "\r", "+", "-", "=", "@"] as const;
const CENTS_PER_REAL = 100;
const FRACTION_DIGIT_COUNT = 2;

export function costsCsvResponse(view: LotView): Response {
  const amounts = view.analysis.evaluation.result?.lineAmountsInCents ?? [];
  const rows = [
    [["label", "group", "kind", "timing", "evidence", "source", "amount"]],
    view.analysis.scenario.costLines.map((line, index) => csvLine(line, amounts[index] ?? null)),
    view.analysis.debtLine == null
      ? []
      : [csvLine(view.analysis.debtLine, view.analysis.debtLine.amountInCents)],
  ].flat();
  return csvResponse(
    rows.map((row) => row.map((cell) => csvCell(cell)).join(",")).join("\n"),
    `costs-${view.opportunity.id}.csv`,
  );
}

function csvLine(line: CostLine, amountInCents: number | null): string[] {
  return [
    inertText(line.label),
    line.group,
    line.kind,
    line.timing,
    line.evidence.evidenceClass,
    inertText(line.evidence.source),
    centsToInput(amountInCents),
  ];
}

function inertText(text: string): string {
  return formulaStarts.some((start) => text.startsWith(start)) ? `'${text}` : text;
}

function csvCell(text: string): string {
  return /[",\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function centsToInput(amountInCents: number | null): string {
  if (amountInCents == null) {
    return "";
  }
  const sign = amountInCents < 0 ? "-" : "";
  const magnitude = Math.abs(amountInCents);
  const reais = Math.trunc(magnitude / CENTS_PER_REAL);
  const cents = String(magnitude % CENTS_PER_REAL).padStart(FRACTION_DIGIT_COUNT, "0");
  return `${sign}${String(reais)}.${cents}`;
}
