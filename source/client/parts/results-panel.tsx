import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotAnalysis } from '#source/contract/shared.ts';
import {
  copy,
  missingInputLabel,
  saleInMonthsText,
  scenarioCaseLabel,
  scenarioCasesNote,
} from '#source/client/copy.ts';
import { formatMoney, formatPercent } from '#source/client/format.ts';
import { annualizedReturn, caseSettings } from '#source/domain/scenario-cases.ts';

export function ResultsPanel(props: ResultsPanelProps): JSX.Element {
  return (
    <Show
      fallback={
        <section class="panel">
          <h2>{copy.scenario}</h2>
          <p>
            {copy.missingInput}:{' '}
            {props.analysis.evaluation.missingInputs
              .map((missing) => missingInputLabel(missing))
              .join(', ')}
          </p>
        </section>
      }
      when={props.analysis.evaluation.result}
    >
      {(result) => (
        <section aria-labelledby="results-title" class="panel">
          <h2 id="results-title">{copy.scenario}</h2>
          <table class="sheet">
            <thead>
              <tr>
                <th scope="col">{copy.metric}</th>
                <th scope="col">{copy.formula}</th>
                <th class="number" scope="col">
                  {copy.result}
                </th>
              </tr>
            </thead>
            <tbody>
              <ResultRow
                formula={`${formatMoney(result().bidInCents)} + ${formatMoney(result().totalCostInCents - result().bidInCents)}`}
                metric={copy.totalCost}
                value={formatMoney(result().totalCostInCents)}
              />
              <ResultRow
                formula={`${formatMoney(result().salePriceInCents)} - ${formatMoney(result().totalCostInCents)}`}
                metric={copy.profit}
                value={formatMoney(result().profitInCents)}
              />
              <ResultRow
                formula={`${formatMoney(result().profitInCents)} / ${formatMoney(result().totalCostInCents)}`}
                metric={copy.returnOnTotalCost}
                value={formatPercent(result().returnOnTotalCostInBasisPoints)}
              />
              <ResultRow
                formula={`${formatMoney(result().profitInCents)} / ${formatMoney(result().bidInCents)}`}
                metric={copy.returnOnBid}
                value={formatPercent(result().returnOnBidInBasisPoints)}
              />
              <ResultRow
                formula={annualizedFormula(
                  result().returnOnTotalCostInBasisPoints,
                  props.analysis.scenario.monthsToSale,
                )}
                metric={copy.annualizedReturn}
                value={formatPercent(
                  annualizedReturn(
                    result().returnOnTotalCostInBasisPoints,
                    props.analysis.scenario.monthsToSale,
                  ),
                )}
              />
            </tbody>
          </table>
          <Show when={result().incomeTaxInCents > 0}>
            <p class="muted">{copy.incomeTaxNote}</p>
          </Show>
          <ScenarioCases analysis={props.analysis} />
          <BreakEven analysis={props.analysis} />
          <Sensitivity analysis={props.analysis} />
        </section>
      )}
    </Show>
  );
}

function ScenarioCases(props: ResultsPanelProps): JSX.Element {
  return (
    <Show when={props.analysis.scenarioCases.length > 0}>
      <h3>{copy.scenarioCases}</h3>
      <table class="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.scenarioCase}</th>
            <th class="number" scope="col">
              {copy.monthsColumn}
            </th>
            <th class="number" scope="col">
              {copy.salePrice}
            </th>
            <th class="number" scope="col">
              {copy.profit}
            </th>
            <th class="number" scope="col">
              {copy.returnOnTotalCost}
            </th>
            <th class="number" scope="col">
              {copy.annualizedReturn}
            </th>
          </tr>
        </thead>
        <tbody>
          <For each={props.analysis.scenarioCases}>
            {(row) => (
              <tr>
                <th scope="row">{scenarioCaseLabel(row.scenarioCase)}</th>
                <td class="number" data-label={copy.monthsColumn}>
                  {row.monthsToSale == null ? '' : String(row.monthsToSale)}
                </td>
                <td class="number" data-label={copy.salePrice}>
                  {formatMoney(row.salePriceInCents)}
                </td>
                <td class="number" data-label={copy.profit}>
                  {formatMoney(row.profitInCents)}
                </td>
                <td class="number" data-label={copy.returnOnTotalCost}>
                  {formatPercent(row.returnOnTotalCostInBasisPoints)}
                </td>
                <td class="number" data-label={copy.annualizedReturn}>
                  {formatPercent(row.annualizedReturnInBasisPoints)}
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <p class="muted">{scenarioCasesNote(caseSettings())}</p>
    </Show>
  );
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

function ResultRow(props: ResultRowProps): JSX.Element {
  return (
    <tr>
      <th scope="row">{props.metric}</th>
      <td data-label={copy.formula}>{props.formula}</td>
      <td class="number" data-label={copy.result}>
        {props.value}
      </td>
    </tr>
  );
}

function BreakEven(props: ResultsPanelProps): JSX.Element {
  return (
    <>
      <h3>{copy.breakEvenTitle}</h3>
      <dl class="figures">
        <div class="figure-item">
          <dt>{copy.saleDrop}</dt>
          <dd>{formatPercent(props.analysis.breakEven?.saleDropInBasisPoints ?? null)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.costRise}</dt>
          <dd>{formatPercent(props.analysis.breakEven?.costRiseInBasisPoints ?? null)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.bidLimit}</dt>
          <dd>{formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.returnCeiling}</dt>
          <dd>{formatMoney(props.analysis.returnCeilingInCents)}</dd>
        </div>
      </dl>
      <p class="muted">{copy.breakEvenNote}</p>
    </>
  );
}

function Sensitivity(props: ResultsPanelProps): JSX.Element {
  return (
    <>
      <h3>{copy.sensitivity}</h3>
      <table class="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.salePrice}</th>
            <th class="number" scope="col">
              {copy.profit}
            </th>
            <th class="number" scope="col">
              {copy.returnOnTotalCost}
            </th>
          </tr>
        </thead>
        <tbody>
          <For each={props.analysis.salePriceRows}>
            {(row) => (
              <SensitivityRow
                heading={`${formatPercent(row.shareOfSalePriceInBasisPoints)} · ${formatMoney(row.salePriceInCents)}`}
                profitInCents={row.profitInCents}
                returnInBasisPoints={row.returnOnTotalCostInBasisPoints}
              />
            )}
          </For>
          <For each={props.analysis.monthsRows}>
            {(row) => (
              <SensitivityRow
                heading={saleInMonthsText(formatMoney(row.salePriceInCents), row.monthsToSale)}
                profitInCents={row.profitInCents}
                returnInBasisPoints={row.returnOnTotalCostInBasisPoints}
              />
            )}
          </For>
        </tbody>
      </table>
    </>
  );
}

function SensitivityRow(props: SensitivityRowProps): JSX.Element {
  return (
    <tr>
      <th scope="row">{props.heading}</th>
      <td class="number" data-label={copy.profit}>
        {formatMoney(props.profitInCents)}
      </td>
      <td class="number" data-label={copy.returnOnTotalCost}>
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
