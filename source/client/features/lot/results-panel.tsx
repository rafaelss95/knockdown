import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view.tsx';
import type { LotAnalysis } from '#source/contract/shared.ts';
import {
  copy,
  missingInputLabel,
  saleInMonthsText,
  scenarioCaseLabel,
  scenarioCasesNote,
} from '#source/client/copy.ts';
import { DataView } from '#source/client/design-system/data-view.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { formatMoney, formatPercent } from '#source/client/format.ts';
import { annualizedReturn, caseSettings } from '#source/domain/scenario-cases.ts';

const resultColumns: readonly DataColumn<ResultLine>[] = [
  { label: copy.metric, value: (line) => line.metric },
  { label: copy.formula, value: (line) => line.formula },
  { isNumeric: true, label: copy.result, value: (line) => line.value },
];
const caseColumns: readonly DataColumn<CaseLine>[] = [
  { label: copy.scenarioCase, value: (line) => scenarioCaseLabel(line.scenarioCase) },
  {
    isNumeric: true,
    label: copy.monthsColumn,
    value: (line) => (line.monthsToSale == null ? '' : String(line.monthsToSale)),
  },
  { isNumeric: true, label: copy.salePrice, value: (line) => formatMoney(line.salePriceInCents) },
  { isNumeric: true, label: copy.profit, value: (line) => formatMoney(line.profitInCents) },
  {
    isNumeric: true,
    label: copy.returnOnTotalCost,
    value: (line) => formatPercent(line.returnOnTotalCostInBasisPoints),
  },
  {
    isNumeric: true,
    label: copy.annualizedReturn,
    value: (line) => formatPercent(line.annualizedReturnInBasisPoints),
  },
];
const shortCaseColumns: readonly DataColumn<CaseLine>[] = [
  { label: copy.scenarioCase, value: (line) => scenarioCaseLabel(line.scenarioCase) },
  { isNumeric: true, label: copy.caseSale, value: (line) => formatMoney(line.salePriceInCents) },
  { isNumeric: true, label: copy.profit, value: (line) => formatMoney(line.profitInCents) },
  {
    isNumeric: true,
    label: copy.caseReturn,
    value: (line) => formatPercent(line.returnOnTotalCostInBasisPoints),
  },
  {
    isNumeric: true,
    label: copy.caseYear,
    value: (line) => formatPercent(line.annualizedReturnInBasisPoints),
  },
];
const sensitivityColumns: readonly DataColumn<SensitivityLine>[] = [
  { label: copy.salePrice, value: (line) => line.heading },
  { isNumeric: true, label: copy.profit, value: (line) => formatMoney(line.profitInCents) },
  {
    isNumeric: true,
    label: copy.returnOnTotalCost,
    value: (line) => formatPercent(line.returnInBasisPoints),
  },
];

export function ResultsPanel(props: ResultsPanelProps): ReactNode {
  const { result } = props.analysis.evaluation;
  if (result == null) {
    return <MissingResults analysis={props.analysis} />;
  }
  const lines: readonly ResultLine[] = [
    {
      formula: `${formatMoney(result.bidInCents)} + ${formatMoney(result.totalCostInCents - result.bidInCents)}`,
      metric: copy.totalCost,
      value: formatMoney(result.totalCostInCents),
    },
    {
      formula: `${formatMoney(result.salePriceInCents)} - ${formatMoney(result.totalCostInCents)}`,
      metric: copy.profit,
      value: formatMoney(result.profitInCents),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.totalCostInCents)}`,
      metric: copy.returnOnTotalCost,
      value: formatPercent(result.returnOnTotalCostInBasisPoints),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.bidInCents)}`,
      metric: copy.returnOnBid,
      value: formatPercent(result.returnOnBidInBasisPoints),
    },
    {
      formula: annualizedFormula(
        result.returnOnTotalCostInBasisPoints,
        props.analysis.scenario.monthsToSale,
      ),
      metric: copy.annualizedReturn,
      value: formatPercent(
        annualizedReturn(
          result.returnOnTotalCostInBasisPoints,
          props.analysis.scenario.monthsToSale,
        ),
      ),
    },
  ];
  return (
    <section aria-labelledby="results-title" className="panel">
      <h2 id="results-title">{copy.scenario}</h2>
      <DataView
        columns={resultColumns}
        name="results"
        rowKey={(line) => line.metric}
        rows={lines}
      />
      {result.incomeTaxInCents > 0 ? <p className="panel-note">{copy.incomeTaxNote}</p> : null}
      <ScenarioCases analysis={props.analysis} />
      <BreakEven analysis={props.analysis} />
      <Sensitivity analysis={props.analysis} />
    </section>
  );
}

export function ScenarioCasesPanel(props: ResultsPanelProps): ReactNode {
  if (props.analysis.evaluation.result == null) {
    return <MissingResults analysis={props.analysis} />;
  }
  return props.analysis.scenarioCases.length > 0 ? (
    <section aria-labelledby="cases-title" className="panel">
      <h2 id="cases-title">{copy.scenarioCases}</h2>
      <DataView
        columns={shortCaseColumns}
        isCardsOnly
        name="cases"
        rowKey={(line) => line.scenarioCase}
        rowTone={caseTone}
        rows={props.analysis.scenarioCases}
      />
      <p className="panel-note">{scenarioCasesNote(caseSettings())}</p>
    </section>
  ) : null;
}

function MissingResults(props: ResultsPanelProps): ReactNode {
  return (
    <section className="panel">
      <h2>{copy.scenario}</h2>
      <p>
        {copy.missingInput}:{' '}
        {props.analysis.evaluation.missingInputs
          .map((missing) => missingInputLabel(missing))
          .join(', ')}
      </p>
    </section>
  );
}

function ScenarioCases(props: ResultsPanelProps): ReactNode {
  return props.analysis.scenarioCases.length > 0 ? (
    <>
      <h3>{copy.scenarioCases}</h3>
      <DataView
        columns={caseColumns}
        isCardsOnly
        name="cases"
        rowKey={(line) => line.scenarioCase}
        rowTone={caseTone}
        rows={props.analysis.scenarioCases}
      />
      <p className="panel-note">{scenarioCasesNote(caseSettings())}</p>
    </>
  ) : null;
}

function BreakEven(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <h3>{copy.breakEvenTitle}</h3>
      <FigureList
        figures={[
          {
            label: copy.saleDrop,
            value: formatPercent(props.analysis.breakEven?.saleDropInBasisPoints ?? null),
          },
          {
            label: copy.costRise,
            value: formatPercent(props.analysis.breakEven?.costRiseInBasisPoints ?? null),
          },
          {
            label: copy.bidLimit,
            value: formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null),
          },
          { label: copy.returnCeiling, value: formatMoney(props.analysis.returnCeilingInCents) },
        ]}
      />
      <p className="panel-note">{copy.breakEvenNote}</p>
    </>
  );
}

function Sensitivity(props: ResultsPanelProps): ReactNode {
  const lines: SensitivityLine[] = [];
  for (const row of props.analysis.salePriceRows) {
    lines.push({
      heading: `${formatPercent(row.shareOfSalePriceInBasisPoints)} · ${formatMoney(row.salePriceInCents)}`,
      profitInCents: row.profitInCents,
      returnInBasisPoints: row.returnOnTotalCostInBasisPoints,
    });
  }
  for (const row of props.analysis.monthsRows) {
    lines.push({
      heading: saleInMonthsText(formatMoney(row.salePriceInCents), row.monthsToSale),
      profitInCents: row.profitInCents,
      returnInBasisPoints: row.returnOnTotalCostInBasisPoints,
    });
  }
  return (
    <>
      <h3>{copy.sensitivity}</h3>
      <DataView
        columns={sensitivityColumns}
        name="sensitivity"
        rowKey={(line) => line.heading}
        rows={lines}
      />
    </>
  );
}

function caseTone(line: CaseLine): string | null {
  return (line.profitInCents ?? 0) < 0 ? 'loss' : null;
}

function annualizedFormula(
  returnInBasisPoints: number | null,
  monthsToSale: number | null,
): string {
  if (returnInBasisPoints == null || monthsToSale == null) {
    return '';
  }
  return `(1 + ${formatPercent(returnInBasisPoints)}) ^ (12 / ${String(monthsToSale)}) - 1`;
}

type CaseLine = LotAnalysis['scenarioCases'][number];

type ResultLine = {
  formula: string;
  metric: string;
  value: string;
};

type ResultsPanelProps = {
  analysis: LotAnalysis;
};

type SensitivityLine = {
  heading: string;
  profitInCents: number;
  returnInBasisPoints: number | null;
};
