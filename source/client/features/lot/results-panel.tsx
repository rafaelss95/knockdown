import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { LotAnalysis } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Subheading, TextSize } from '#source/client/design-system/typography';
import { formatMoney, formatPercent } from '#source/client/format';
import { missingInputLabel, scenarioCaseLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { saleInMonthsText, scenarioCasesNote } from '#source/client/texts/sentences';

const resultColumns = [
  { label: screenCopy.scenario.metric, value: (line): string | null => line.metric },
  { label: screenCopy.scenario.formula, value: (line): string | null => line.formula },
  { isNumeric: true, label: copy.common.result, value: (line): string | null => line.value },
] as const satisfies ReadonlyArray<DataColumn<ResultLine>>;
const caseNameColumn: DataColumn<CaseLine> = {
  label: screenCopy.scenario.case,
  value: (line): string => scenarioCaseLabel(line.scenarioCase),
};
const profitColumn: DataColumn<ProfitLine> = {
  isNumeric: true,
  label: screenCopy.verdict.profit,
  value: (line): string => formatMoney(line.profitInCents),
};
const caseColumns = [
  caseNameColumn,
  {
    isNumeric: true,
    label: screenCopy.scenario.monthsColumn,
    value: (line): string => (line.monthsToSale == null ? '' : String(line.monthsToSale)),
  },
  ...caseFigureColumns({
    returnLabel: screenCopy.verdict.returnOnTotalCost,
    saleLabel: copy.lot.salePrice,
    yearLabel: screenCopy.verdict.annualizedReturn,
  }),
] as const satisfies ReadonlyArray<DataColumn<CaseLine>>;
const shortCaseColumns = [
  caseNameColumn,
  ...caseFigureColumns({
    returnLabel: screenCopy.scenario.caseReturn,
    saleLabel: screenCopy.scenario.caseSale,
    yearLabel: screenCopy.scenario.caseYear,
  }),
] as const satisfies ReadonlyArray<DataColumn<CaseLine>>;
const sensitivityColumns = [
  { label: copy.lot.salePrice, value: (line): string => line.heading },
  profitColumn,
  {
    isNumeric: true,
    label: screenCopy.verdict.returnOnTotalCost,
    value: (line): string => formatPercent(line.returnInBasisPoints),
  },
] as const satisfies ReadonlyArray<DataColumn<SensitivityLine>>;

export function ResultsPanel(props: ResultsPanelProps): ReactNode {
  const { result } = props.analysis.evaluation;
  if (result == null) {
    return <MissingResults analysis={props.analysis} />;
  }
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.title}>
      <DataView
        columns={resultColumns}
        name="results"
        rowKey={(line) => line.metric}
        rows={resultLines(props.analysis, result)}
      />
      {result.incomeTaxInCents > 0 ? (
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {screenCopy.assumption.incomeTaxNote}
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
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.cases}>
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
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {scenarioCasesNote()}
      </Paragraph>
    </>
  );
}

function caseFigureColumns(labels: CaseFigureLabels): ReadonlyArray<DataColumn<CaseLine>> {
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
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.title}>
      <Paragraph size={TextSize.BODY}>
        {screenCopy.scenario.missingInput}:{' '}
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
      <Subheading>{screenCopy.scenario.cases}</Subheading>
      <CasesTable analysis={props.analysis} columns={caseColumns} />
    </>
  ) : null;
}

function BreakEven(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <Subheading>{screenCopy.scenario.breakEvenTitle}</Subheading>
      <FigureList
        figures={[
          {
            label: screenCopy.scenario.saleDrop,
            value: formatPercent(props.analysis.breakEven?.saleDropInBasisPoints ?? null),
          },
          {
            label: screenCopy.scenario.costRise,
            value: formatPercent(props.analysis.breakEven?.costRiseInBasisPoints ?? null),
          },
          {
            label: copy.bid.limit,
            value: formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null),
          },
          {
            label: screenCopy.verdict.returnCeiling,
            value: formatMoney(props.analysis.returnCeilingInCents),
          },
        ]}
      />
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {screenCopy.scenario.breakEvenNote}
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
      <Subheading>{screenCopy.scenario.sensitivity}</Subheading>
      <DataView
        columns={sensitivityColumns}
        name="sensitivity"
        rowKey={(line) => line.heading}
        rows={lines}
      />
    </>
  );
}

function caseTone(line: CaseLine): Tone | null {
  return (line.profitInCents ?? 0) < 0 ? Tone.DANGER : null;
}

function annualizedFormula(
  returnInBasisPoints: number | null,
  monthsToSale: number | null,
): string | null {
  if (returnInBasisPoints == null || monthsToSale == null) {
    return null;
  }
  return `(1 + ${formatPercent(returnInBasisPoints)}) ^ (12 / ${String(monthsToSale)}) - 1`;
}

function resultLines(analysis: LotAnalysis, result: DealResult): ReadonlyArray<ResultLine> {
  return [
    {
      formula: `${formatMoney(result.bidInCents)} + ${formatMoney(result.totalCostInCents - result.bidInCents)}`,
      metric: screenCopy.cost.total,
      value: formatMoney(result.totalCostInCents),
    },
    {
      formula: `${formatMoney(result.salePriceInCents)} - ${formatMoney(result.totalCostInCents)}`,
      metric: screenCopy.verdict.profit,
      value: formatMoney(result.profitInCents),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.totalCostInCents)}`,
      metric: screenCopy.verdict.returnOnTotalCost,
      value: formatPercent(result.returnOnTotalCostInBasisPoints),
    },
    {
      formula: `${formatMoney(result.profitInCents)} / ${formatMoney(result.bidInCents)}`,
      metric: screenCopy.verdict.returnOnBid,
      value: formatPercent(result.returnOnBidInBasisPoints),
    },
    {
      formula: annualizedFormula(
        result.returnOnTotalCostInBasisPoints,
        analysis.scenario.monthsToSale,
      ),
      metric: screenCopy.verdict.annualizedReturn,
      value: formatPercent(analysis.annualizedReturnInBasisPoints),
    },
  ];
}

type CaseFigureLabels = { returnLabel: string; saleLabel: string; yearLabel: string };

type CaseLine = LotAnalysis['scenarioCases'][number];

type CasesTableProps = { analysis: LotAnalysis; columns: ReadonlyArray<DataColumn<CaseLine>> };

type ProfitLine = { profitInCents: number | null };

type ResultLine = { formula: string | null; metric: string; value: string };

type ResultsPanelProps = { analysis: LotAnalysis };

type SensitivityLine = {
  heading: string;
  profitInCents: number;
  returnInBasisPoints: number | null;
};

type DealResult = Exclude<LotAnalysis['evaluation']['result'], null>;
