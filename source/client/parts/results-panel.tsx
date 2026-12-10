import type { ReactNode } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import {
  copy,
  missingInputLabel,
  saleInMonthsText,
  scenarioCaseLabel,
  scenarioCasesNote,
} from '#source/client/copy.ts';
import { formatMoney, formatPercent } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { annualizedReturn, caseSettings } from '#source/domain/scenario-cases.ts';

export function ResultsPanel(props: ResultsPanelProps): ReactNode {
  return props.analysis.evaluation.result ? (
    <section aria-labelledby="results-title" className="panel">
      <h2 id="results-title">{copy.scenario}</h2>
      <table className="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.metric}</th>
            <th scope="col">{copy.formula}</th>
            <th className="number" scope="col">
              {copy.result}
            </th>
          </tr>
        </thead>
        <tbody>
          <ResultRow
            formula={`${formatMoney(props.analysis.evaluation.result.bidInCents)} + ${formatMoney(props.analysis.evaluation.result.totalCostInCents - props.analysis.evaluation.result.bidInCents)}`}
            metric={copy.totalCost}
            value={formatMoney(props.analysis.evaluation.result.totalCostInCents)}
          />
          <ResultRow
            formula={`${formatMoney(props.analysis.evaluation.result.salePriceInCents)} - ${formatMoney(props.analysis.evaluation.result.totalCostInCents)}`}
            metric={copy.profit}
            value={formatMoney(props.analysis.evaluation.result.profitInCents)}
          />
          <ResultRow
            formula={`${formatMoney(props.analysis.evaluation.result.profitInCents)} / ${formatMoney(props.analysis.evaluation.result.totalCostInCents)}`}
            metric={copy.returnOnTotalCost}
            value={formatPercent(props.analysis.evaluation.result.returnOnTotalCostInBasisPoints)}
          />
          <ResultRow
            formula={`${formatMoney(props.analysis.evaluation.result.profitInCents)} / ${formatMoney(props.analysis.evaluation.result.bidInCents)}`}
            metric={copy.returnOnBid}
            value={formatPercent(props.analysis.evaluation.result.returnOnBidInBasisPoints)}
          />
          <ResultRow
            formula={annualizedFormula(
              props.analysis.evaluation.result.returnOnTotalCostInBasisPoints,
              props.analysis.scenario.monthsToSale,
            )}
            metric={copy.annualizedReturn}
            value={formatPercent(
              annualizedReturn(
                props.analysis.evaluation.result.returnOnTotalCostInBasisPoints,
                props.analysis.scenario.monthsToSale,
              ),
            )}
          />
        </tbody>
      </table>
      {props.analysis.evaluation.result.incomeTaxInCents > 0 ? (
        <p className="muted">{copy.incomeTaxNote}</p>
      ) : null}
      <ScenarioCases analysis={props.analysis} />
      <BreakEven analysis={props.analysis} />
      <Sensitivity analysis={props.analysis} />
    </section>
  ) : (
    <MissingResults analysis={props.analysis} />
  );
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

export function ScenarioCasesPanel(props: ResultsPanelProps): ReactNode {
  if (props.analysis.evaluation.result == null) {
    return <MissingResults analysis={props.analysis} />;
  }
  return props.analysis.scenarioCases.length > 0 ? (
    <section aria-labelledby="cases-title" className="panel">
      <h2 id="cases-title">{copy.scenarioCases}</h2>
      <table className="case-table">
        <thead>
          <tr>
            <th scope="col">{copy.scenarioCase}</th>
            <th scope="col">{copy.caseSale}</th>
            <th scope="col">{copy.profit}</th>
            <th scope="col">{copy.caseReturn}</th>
            <th scope="col">{copy.caseYear}</th>
          </tr>
        </thead>
        <tbody>
          {props.analysis.scenarioCases.map((row) => (
            <tr
              data-tone={(row.profitInCents ?? 0) < 0 ? 'loss' : undefined}
              key={row.scenarioCase}
            >
              <th scope="row">{scenarioCaseLabel(row.scenarioCase)}</th>
              <td>{formatMoney(row.salePriceInCents)}</td>
              <td>{formatMoney(row.profitInCents)}</td>
              <td>{formatPercent(row.returnOnTotalCostInBasisPoints)}</td>
              <td>{formatPercent(row.annualizedReturnInBasisPoints)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="panel-note">{scenarioCasesNote(caseSettings())}</p>
    </section>
  ) : null;
}

function ScenarioCases(props: ResultsPanelProps): ReactNode {
  return props.analysis.scenarioCases.length > 0 ? (
    <>
      <h3>{copy.scenarioCases}</h3>
      <table className="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.scenarioCase}</th>
            <th className="number" scope="col">
              {copy.monthsColumn}
            </th>
            <th className="number" scope="col">
              {copy.salePrice}
            </th>
            <th className="number" scope="col">
              {copy.profit}
            </th>
            <th className="number" scope="col">
              {copy.returnOnTotalCost}
            </th>
            <th className="number" scope="col">
              {copy.annualizedReturn}
            </th>
          </tr>
        </thead>
        <tbody>
          {props.analysis.scenarioCases.map((row) => (
            <tr key={contentKey(row)}>
              <th scope="row">{scenarioCaseLabel(row.scenarioCase)}</th>
              <td className="number" data-label={copy.monthsColumn}>
                {row.monthsToSale == null ? '' : String(row.monthsToSale)}
              </td>
              <td className="number" data-label={copy.salePrice}>
                {formatMoney(row.salePriceInCents)}
              </td>
              <td className="number" data-label={copy.profit}>
                {formatMoney(row.profitInCents)}
              </td>
              <td className="number" data-label={copy.returnOnTotalCost}>
                {formatPercent(row.returnOnTotalCostInBasisPoints)}
              </td>
              <td className="number" data-label={copy.annualizedReturn}>
                {formatPercent(row.annualizedReturnInBasisPoints)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">{scenarioCasesNote(caseSettings())}</p>
    </>
  ) : null;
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

function ResultRow(props: ResultRowProps): ReactNode {
  return (
    <tr>
      <th scope="row">{props.metric}</th>
      <td data-label={copy.formula}>{props.formula}</td>
      <td className="number" data-label={copy.result}>
        {props.value}
      </td>
    </tr>
  );
}

function BreakEven(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <h3>{copy.breakEvenTitle}</h3>
      <dl className="figures">
        <div className="figure-item">
          <dt>{copy.saleDrop}</dt>
          <dd>{formatPercent(props.analysis.breakEven?.saleDropInBasisPoints ?? null)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.costRise}</dt>
          <dd>{formatPercent(props.analysis.breakEven?.costRiseInBasisPoints ?? null)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.bidLimit}</dt>
          <dd>{formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.returnCeiling}</dt>
          <dd>{formatMoney(props.analysis.returnCeilingInCents)}</dd>
        </div>
      </dl>
      <p className="muted">{copy.breakEvenNote}</p>
    </>
  );
}

function Sensitivity(props: ResultsPanelProps): ReactNode {
  return (
    <>
      <h3>{copy.sensitivity}</h3>
      <table className="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.salePrice}</th>
            <th className="number" scope="col">
              {copy.profit}
            </th>
            <th className="number" scope="col">
              {copy.returnOnTotalCost}
            </th>
          </tr>
        </thead>
        <tbody>
          {props.analysis.salePriceRows.map((row) => (
            <SensitivityRow
              key={contentKey(row)}
              heading={`${formatPercent(row.shareOfSalePriceInBasisPoints)} · ${formatMoney(row.salePriceInCents)}`}
              profitInCents={row.profitInCents}
              returnInBasisPoints={row.returnOnTotalCostInBasisPoints}
            />
          ))}
          {props.analysis.monthsRows.map((row) => (
            <SensitivityRow
              key={contentKey(row)}
              heading={saleInMonthsText(formatMoney(row.salePriceInCents), row.monthsToSale)}
              profitInCents={row.profitInCents}
              returnInBasisPoints={row.returnOnTotalCostInBasisPoints}
            />
          ))}
        </tbody>
      </table>
    </>
  );
}

function SensitivityRow(props: SensitivityRowProps): ReactNode {
  return (
    <tr>
      <th scope="row">{props.heading}</th>
      <td className="number" data-label={copy.profit}>
        {formatMoney(props.profitInCents)}
      </td>
      <td className="number" data-label={copy.returnOnTotalCost}>
        {formatPercent(props.returnInBasisPoints)}
      </td>
    </tr>
  );
}

type ResultRowProps = {
  formula: string;
  metric: string;
  value: string;
};

type ResultsPanelProps = {
  analysis: LotAnalysis;
};

type SensitivityRowProps = {
  heading: string;
  profitInCents: number;
  returnInBasisPoints: number | null;
};
