import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { LotAnalysis } from '#source/contract/shared';
import {
  copy,
  missingInputLabel,
  saleInMonthsText,
  scenarioCaseLabel,
  scenarioCasesNote,
} from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Paragraph, Subheading, TextSize, TextTone } from '#source/client/design-system/typography';
import { formatMoney, formatPercent } from '#source/client/format';
import { caseSettings } from '#source/domain/scenario-cases';

const resultColumns: readonly DataColumn<ResultLine>[] = [
  { label: copy.scenario.metric, value: (line) => line.metric },
  { label: copy.scenario.formula, value: (line) => line.formula },
  { isNumeric: true, label: copy.common.result, value: (line) => line.value },
];
const caseNameColumn: DataColumn<CaseLine> = {
  label: copy.scenario.case,
  value: (line) => scenarioCaseLabel(line.scenarioCase),
};
const profitColumn: DataColumn<ProfitLine> = {
  isNumeric: true,
  label: copy.verdict.profit,
  value: (line) => formatMoney(line.profitInCents),
};
const caseColumns: readonly DataColumn<CaseLine>[] = [
  caseNameColumn,
  {
    isNumeric: true,
    label: copy.scenario.monthsColumn,
    value: (line) => (line.monthsToSale == null ? '' : String(line.monthsToSale)),
  },
  ...caseFigureColumns({
    returnLabel: copy.verdict.returnOnTotalCost,
    saleLabel: copy.lot.salePrice,
    yearLabel: copy.verdict.annualizedReturn,
  }),
];
const shortCaseColumns: readonly DataColumn<CaseLine>[] = [
  caseNameColumn,
  ...caseFigureColumns({
    returnLabel: copy.scenario.caseReturn,
    saleLabel: copy.scenario.caseSale,
    yearLabel: copy.scenario.caseYear,
  }),
];
const sensitivityColumns: readonly DataColumn<SensitivityLine>[] = [
  { label: copy.lot.salePrice, value: (line) => line.heading },
  profitColumn,
  {
    isNumeric: true,
    label: copy.verdict.returnOnTotalCost,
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
      metric: copy.cost.total,
      value: formatMoney(result.totalCostInCents),
    },
    {
      formula: `${formatMoney(result.salePriceInCents)} - ${formatMoney(result.totalCostInCents)}`,
      metric: copy.verdict.profit,
      value: formatMoney(result.profitInCents),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.totalCostInCents)}`,
      metric: copy.verdict.returnOnTotalCost,
      value: formatPercent(result.returnOnTotalCostInBasisPoints),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.bidInCents)}`,
      metric: copy.verdict.returnOnBid,
      value: formatPercent(result.returnOnBidInBasisPoints),
    },
    {
      formula: annualizedFormula(
        result.returnOnTotalCostInBasisPoints,
        props.analysis.scenario.monthsToSale,
      ),
      metric: copy.verdict.annualizedReturn,
      value: formatPercent(props.analysis.annualizedReturnInBasisPoints),
    },
  ];
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.scenario.title}>
      <DataView
        columns={resultColumns}
        name="results"
        rowKey={(line) => line.metric}
        rows={lines}
      />
      {result.incomeTaxInCents > 0 ? (
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {copy.assumption.incomeTaxNote}
        </Paragraph>
      ) : null}
      <ScenarioCases analysis={props.analysis} />
      <BreakEven analysis={props.analysis} />
      <Sensitivity analysis={props.analysis} />
    </Panel>
  );
}

export function ScenarioCasesPanel(props: ResultsPanelProps): ReactNode {
  if (props.analysis.evaluation.result == null) {
    return <MissingResults analysis={props.analysis} />;
  }
  return props.analysis.scenarioCases.length > 0 ? (
    <Panel look={PanelStyle.PLAIN} title={copy.scenario.cases}>
      <CasesTable analysis={props.analysis} columns={shortCaseColumns} />
    </Panel>
  ) : null;
}

function CasesTable(props: CasesTableProps): ReactNode {
  return (
    <>
      <DataView
        columns={props.columns}
        isCardsOnly
        name="cases"
        rowKey={(line) => line.scenarioCase}
        rowTone={caseTone}
        rows={props.analysis.scenarioCases}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {scenarioCasesNote(caseSettings)}
      </Paragraph>
    </>
  );
}

function caseFigureColumns(labels: CaseFigureLabels): readonly DataColumn<CaseLine>[] {
  return [
    {
      isNumeric: true,
      label: labels.saleLabel,
      value: (line) => formatMoney(line.salePriceInCents),
    },
    profitColumn,
    {
      isNumeric: true,
      label: labels.returnLabel,
      value: (line) => formatPercent(line.returnOnTotalCostInBasisPoints),
    },
    {
      isNumeric: true,
      label: labels.yearLabel,
      value: (line) => formatPercent(line.annualizedReturnInBasisPoints),
    },
  ];
}

function MissingResults(props: ResultsPanelProps): ReactNode {
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.scenario.title}>
      <Paragraph size={TextSize.BODY}>
        {copy.scenario.missingInput}:{' '}
        {props.analysis.evaluation.missingInputs
          .map((missing) => missingInputLabel(missing))
          .join(', ')}
      </Paragraph>
    </Panel>
  );
}

function ScenarioCases(props: ResultsPanelProps): ReactNode {
  return props.analysis.scenarioCases.length > 0 ? (
    <>
      <Subheading>{copy.scenario.cases}</Subheading>
      <CasesTable analysis={props.analysis} columns={caseColumns} />
    </>
  ) : null;
}

function BreakEven(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <Subheading>{copy.scenario.breakEvenTitle}</Subheading>
      <FigureList
        figures={[
          {
            label: copy.scenario.saleDrop,
            value: formatPercent(props.analysis.breakEven?.saleDropInBasisPoints ?? null),
          },
          {
            label: copy.scenario.costRise,
            value: formatPercent(props.analysis.breakEven?.costRiseInBasisPoints ?? null),
          },
          {
            label: copy.bid.limit,
            value: formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null),
          },
          {
            label: copy.verdict.returnCeiling,
            value: formatMoney(props.analysis.returnCeilingInCents),
          },
        ]}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.scenario.breakEvenNote}
      </Paragraph>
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
      <Subheading>{copy.scenario.sensitivity}</Subheading>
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

type CaseFigureLabels = {
  readonly returnLabel: string;
  readonly saleLabel: string;
  readonly yearLabel: string;
};

type CaseLine = LotAnalysis['scenarioCases'][number];

type CasesTableProps = {
  readonly analysis: LotAnalysis;
  readonly columns: readonly DataColumn<CaseLine>[];
};

type ProfitLine = { readonly profitInCents: number | null };

type ResultLine = { readonly formula: string; readonly metric: string; readonly value: string };

type ResultsPanelProps = { readonly analysis: LotAnalysis };

type SensitivityLine = {
  readonly heading: string;
  readonly profitInCents: number;
  readonly returnInBasisPoints: number | null;
};
