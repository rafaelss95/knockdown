import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createMemo, createSignal, For, Show } from 'solid-js';
import type { DossierView, LotPageView } from '#source/contract/api.ts';
import { loadDossier } from '#source/client/api/lots.ts';
import { copy, costKindLabel, evidenceLabel, lotFieldLabel } from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { formatDateTime, formatMoney } from '#source/client/format.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ChecklistPanel } from '#source/client/parts/checklist-panel.tsx';
import { DebtsSummary } from '#source/client/parts/debts-panel.tsx';
import { fieldValueText } from '#source/client/parts/lot-facts.tsx';
import { HistoryPanel } from '#source/client/parts/lot-records.tsx';
import { ResultsPanel } from '#source/client/parts/results-panel.tsx';
import { ReviewsSummary } from '#source/client/parts/reviews-panel.tsx';
import { SaleTermsFigures } from '#source/client/parts/sale-terms-panel.tsx';
import { TasksPanel } from '#source/client/parts/tasks-panel.tsx';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function DossierScreen(): JSX.Element {
  const params = useParams();
  const opportunityId = createMemo(() => params['opportunityId'] ?? '');
  const [view, setView] = createSignal(async () => loadDossier(opportunityId()));
  const showLot = (lot: LotPageView): void => {
    setView((current: DossierView) => ({ ...current, lot }));
  };
  usePageTitle(() => copy.dossier);
  useCurrentGroup(() => view().lot.opportunity.groupId);
  return (
    <article class="dossier">
      <h1>
        {copy.dossier} · {lotTitle(view().lot.opportunity.lot)}
      </h1>
      <p class="muted">
        {copy.generatedBy} {view().generatedBy} · {formatDateTime(view().generatedAt)} ·{' '}
        {view().lot.opportunity.lot.district},{' '}
        {view().lot.opportunity.lot.city ?? copy.locationPending} -{' '}
        {view().lot.opportunity.lot.state}
      </p>
      <p class="muted">{copy.breakEvenNote}</p>
      <ResultsPanel analysis={view().lot.analysis} />
      <CostTable view={view().lot} />
      <section class="panel">
        <h2>{copy.saleTerms}</h2>
        <SaleTermsFigures terms={view().lot.saleTerms} />
      </section>
      <FactsTable view={view().lot} />
      <TasksPanel view={view().lot} />
      <ChecklistPanel onView={showLot} view={view().lot} />
      <section class="panel">
        <h2>{copy.debtList}</h2>
        <DebtsSummary onRemove={null} view={view().lot} />
      </section>
      <section class="panel">
        <h2>{copy.professionalReviews}</h2>
        <ReviewsSummary view={view().lot} />
      </section>
      <HistoryPanel view={view().lot} />
    </article>
  );
}

function CostTable(props: DossierPartProps): JSX.Element {
  return (
    <section class="panel">
      <h2>{copy.costSheet}</h2>
      <table class="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.metric}</th>
            <th scope="col">{copy.formula}</th>
            <th scope="col">{copy.evidence}</th>
            <th class="number" scope="col">
              {copy.result}
            </th>
          </tr>
        </thead>
        <tbody>
          <For each={props.view.analysis.scenario.costLines}>
            {(line, index) => (
              <tr>
                <th scope="row">{line.label}</th>
                <td data-label={copy.formula}>{costKindLabel(line.kind)}</td>
                <td data-label={copy.evidence}>{evidenceLabel(line.evidence.evidenceClass)}</td>
                <td class="number" data-label={copy.result}>
                  {formatMoney(
                    props.view.analysis.evaluation.result?.lineAmountsInCents[index()] ?? null,
                  )}
                </td>
              </tr>
            )}
          </For>
          <Show when={props.view.analysis.debtLine}>
            {(line) => (
              <tr>
                <th scope="row">{copy.buyerDebts}</th>
                <td data-label={copy.formula}>{costKindLabel(line().kind)}</td>
                <td data-label={copy.evidence}>{evidenceLabel(line().evidence.evidenceClass)}</td>
                <td class="number" data-label={copy.result}>
                  {formatMoney(line().amountInCents)}
                </td>
              </tr>
            )}
          </Show>
        </tbody>
      </table>
    </section>
  );
}

function FactsTable(props: DossierPartProps): JSX.Element {
  return (
    <section class="panel">
      <h2>{copy.lotFacts}</h2>
      <table class="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.label}</th>
            <th scope="col">{copy.value}</th>
            <th scope="col">{copy.evidence}</th>
            <th scope="col">{copy.source}</th>
          </tr>
        </thead>
        <tbody>
          <For each={props.view.fields}>
            {(entry) => (
              <tr>
                <th scope="row">{lotFieldLabel(entry.field)}</th>
                <td data-label={copy.value}>
                  {fieldValueText(entry.field, entry.current?.value ?? null)}
                </td>
                <td data-label={copy.evidence}>
                  {evidenceLabel(entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING)}
                </td>
                <td data-label={copy.source}>{entry.current?.evidence.source ?? ''}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </section>
  );
}

type DossierPartProps = {
  view: LotPageView;
};
