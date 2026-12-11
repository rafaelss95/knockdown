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
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import {
  Paragraph,
  Subheading,
  TextSize,
  TextTone,
} from '#source/client/design-system/typography.tsx';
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
    <Panel look={PanelStyle.PLAIN} title={copy.scenario}>
      <DataView
        columns={resultColumns}
        name="results"
        rowKey={(line) => line.metric}
        rows={lines}
      />
      {result.incomeTaxInCents > 0 ? (
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {copy.incomeTaxNote}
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
    <Panel look={PanelStyle.PLAIN} title={copy.scenarioCases}>
      <DataView
        columns={shortCaseColumns}
        isCardsOnly
        name="cases"
        rowKey={(line) => line.scenarioCase}
        rowTone={caseTone}
        rows={props.analysis.scenarioCases}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {scenarioCasesNote(caseSettings())}
      </Paragraph>
    </Panel>
  ) : null;
}

function MissingResults(props: ResultsPanelProps): ReactNode {
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.scenario}>
      <Paragraph size={TextSize.BODY}>
        {copy.missingInput}:{' '}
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
      <Subheading>{copy.scenarioCases}</Subheading>
      <DataView
        columns={caseColumns}
        isCardsOnly
        name="cases"
        rowKey={(line) => line.scenarioCase}
        rowTone={caseTone}
        rows={props.analysis.scenarioCases}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {scenarioCasesNote(caseSettings())}
      </Paragraph>
    </>
  ) : null;
}

function BreakEven(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <Subheading>{copy.breakEvenTitle}</Subheading>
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
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.breakEvenNote}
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
      <Subheading>{copy.sensitivity}</Subheading>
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
