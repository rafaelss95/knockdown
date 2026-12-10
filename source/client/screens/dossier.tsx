import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { DossierView, LotPageView } from '#source/contract/api.ts';
import { loadDossier } from '#source/client/api/lots.ts';
import {
  copy,
  costKindLabel,
  evidenceLabel,
  lotFieldLabel,
  lotNumberText,
} from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { formatDateTime, formatMoney } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ChecklistPanel } from '#source/client/parts/checklist-panel.tsx';
import { DebtsSummary } from '#source/client/parts/debts-panel.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { fieldValueText } from '#source/client/parts/lot-facts.tsx';
import { HistoryPanel } from '#source/client/parts/lot-records.tsx';
import { ResultsPanel } from '#source/client/parts/results-panel.tsx';
import { ReviewsSummary } from '#source/client/parts/reviews-panel.tsx';
import { SaleTermsFigures } from '#source/client/parts/sale-terms-panel.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { TasksPanel } from '#source/client/parts/tasks-panel.tsx';
import { VerdictPanel } from '#source/client/parts/verdict-panel.tsx';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function DossierScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params['opportunityId'] ?? '';
  const loaded = useLoadedView(async () => loadDossier(opportunityId), opportunityId);
  usePageTitle(copy.dossier);
  useCurrentGroup(loaded.view?.lot.opportunity.groupId ?? null);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(view) => (
        <DossierContent
          onLot={(lot) => {
            loaded.show({ ...view, lot });
          }}
          view={view}
        />
      )}
    </Loaded>
  );
}

function DossierContent(props: DossierContentProps): ReactNode {
  const { view } = props;
  return (
    <article className="dossier">
      <header className="dossier-head">
        <div className="dossier-heading">
          <p className="section-label">
            {lotNumberText(view.lot.opportunity.lot.sourceIdentifier)}
          </p>
          <h1 className="dossier-title">
            {copy.dossier} · {lotTitle(view.lot.opportunity.lot)}
          </h1>
          <p className="panel-note">
            {view.lot.opportunity.lot.district},{' '}
            {view.lot.opportunity.lot.city ?? copy.locationPending} -{' '}
            {view.lot.opportunity.lot.state}
          </p>
        </div>
        <p className="dossier-meta">
          {copy.generatedBy} {view.generatedBy} · {formatDateTime(view.generatedAt)}
          <br />
          {copy.breakEvenNote}
        </p>
      </header>
      <VerdictPanel analysis={view.lot.analysis} />
      <ResultsPanel analysis={view.lot.analysis} />
      <CostTable view={view.lot} />
      <section className="panel">
        <h2>{copy.saleTerms}</h2>
        <SaleTermsFigures terms={view.lot.saleTerms} />
      </section>
      <FactsTable view={view.lot} />
      <TasksPanel view={view.lot} />
      <ChecklistPanel onView={props.onLot} view={view.lot} />
      <section className="panel">
        <h2>{copy.debtList}</h2>
        <DebtsSummary onRemove={null} view={view.lot} />
      </section>
      <section className="panel">
        <h2>{copy.professionalReviews}</h2>
        <ReviewsSummary view={view.lot} />
      </section>
      <HistoryPanel view={view.lot} />
    </article>
  );
}

function CostTable(props: DossierPartProps): ReactNode {
  return (
    <section className="panel">
      <h2>{copy.costSheet}</h2>
      <table className="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.metric}</th>
            <th scope="col">{copy.formula}</th>
            <th scope="col">{copy.evidence}</th>
            <th className="number" scope="col">
              {copy.result}
            </th>
          </tr>
        </thead>
        <tbody>
          {props.view.analysis.scenario.costLines.map((line, index) => (
            <tr key={contentKey(line)}>
              <th scope="row">{line.label}</th>
              <td data-label={copy.formula}>{costKindLabel(line.kind)}</td>
              <td data-label={copy.evidence}>{evidenceLabel(line.evidence.evidenceClass)}</td>
              <td className="number" data-label={copy.result}>
                {formatMoney(
                  props.view.analysis.evaluation.result?.lineAmountsInCents[index] ?? null,
                )}
              </td>
            </tr>
          ))}
          {props.view.analysis.debtLine ? (
            <tr>
              <th scope="row">{copy.buyerDebts}</th>
              <td data-label={copy.formula}>{costKindLabel(props.view.analysis.debtLine.kind)}</td>
              <td data-label={copy.evidence}>
                {evidenceLabel(props.view.analysis.debtLine.evidence.evidenceClass)}
              </td>
              <td className="number" data-label={copy.result}>
                {formatMoney(props.view.analysis.debtLine.amountInCents)}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </section>
  );
}

function FactsTable(props: DossierPartProps): ReactNode {
  return (
    <section className="panel">
      <h2>{copy.lotFacts}</h2>
      <table className="sheet">
        <thead>
          <tr>
            <th scope="col">{copy.label}</th>
            <th scope="col">{copy.value}</th>
            <th scope="col">{copy.evidence}</th>
            <th scope="col">{copy.source}</th>
          </tr>
        </thead>
        <tbody>
          {props.view.fields.map((entry) => (
            <tr key={contentKey(entry)}>
              <th scope="row">{lotFieldLabel(entry.field)}</th>
              <td data-label={copy.value}>
                {fieldValueText(entry.field, entry.current?.value ?? null)}
              </td>
              <td data-label={copy.evidence}>
                {evidenceLabel(entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING)}
              </td>
              <td data-label={copy.source}>{entry.current?.evidence.source ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

type DossierPartProps = {
  view: LotPageView;
};

type DossierContentProps = {
  onLot: (lot: LotPageView) => void;
  view: DossierView;
};
