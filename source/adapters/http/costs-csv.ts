import type { LotView } from '#source/application/scenario-editing';
import type { CostLine } from '#source/domain/cost-line';
import { csvResponse } from '#source/adapters/http/responses';
import { centsToInput } from '#source/contract/money-text';

const QUOTED_CELL_PATTERN = /[",\n]/u;
const formulaStarts = ['\t', '\r', '+', '-', '=', '@'] as const;

export function costsCsvResponse(view: LotView): Response {
  const amounts = view.analysis.evaluation.result?.lineAmountsInCents ?? [];
  const rows = [
    [['label', 'group', 'kind', 'timing', 'evidence', 'source', 'amount']],
    view.analysis.scenario.costLines.map((line, index) => csvLine(line, amounts[index] ?? null)),
    view.analysis.debtLine == null
      ? []
      : [csvLine(view.analysis.debtLine, view.analysis.debtLine.amountInCents)],
  ].flat();
  return csvResponse(
    rows.map((row) => row.map((cell) => csvCell(cell)).join(',')).join('\n'),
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
    centsToInput(amountInCents) ?? '',
  ];
}

function inertText(text: string): string {
  return formulaStarts.some((start) => text.startsWith(start)) ? `'${text}` : text;
}

function csvCell(text: string): string {
  return QUOTED_CELL_PATTERN.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
