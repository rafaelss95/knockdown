import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/parts/data-table.tsx';
import type { DossierView, LotPageView } from '#source/contract/api.ts';
import type { CostLineKind } from '#source/domain/cost-line.ts';
import type { FieldView } from '#source/domain/lot-evidence.ts';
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
import { useLoadedView } from '#source/client/loaded-view.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { ChecklistPanel } from '#source/client/parts/checklist-panel.tsx';
import { DataTable } from '#source/client/parts/data-table.tsx';
import { DebtsSummary } from '#source/client/parts/debts-panel.tsx';
import { CheckboxField } from '#source/client/parts/fields/checkbox-field.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { fieldValueText } from '#source/client/parts/lot-facts.tsx';
import { HistoryPanel } from '#source/client/parts/lot-records.tsx';
import { ResultsPanel } from '#source/client/parts/results-panel.tsx';
import { ReviewsSummary } from '#source/client/parts/reviews-panel.tsx';
import { SaleTermsFigures } from '#source/client/parts/sale-terms-panel.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { TasksPanel } from '#source/client/parts/tasks-panel.tsx';
import { VerdictPanel } from '#source/client/parts/verdict-panel.tsx';
import { groupLotsPath, lotPath } from '#source/client/paths.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

const costColumns: readonly DataColumn<CostRow>[] = [
  { label: copy.metric, value: (line) => line.label },
  { label: copy.formula, value: (line) => costKindLabel(line.kind) },
  { label: copy.evidence, value: (line) => evidenceLabel(line.evidence) },
  { isNumber: true, label: copy.result, value: (line) => formatMoney(line.amountInCents) },
];
const factColumns: readonly DataColumn<FieldView>[] = [
  { label: copy.label, value: (entry) => lotFieldLabel(entry.field) },
  {
    label: copy.value,
    value: (entry) => fieldValueText(entry.field, entry.current?.value ?? null),
  },
  {
    label: copy.evidence,
    value: (entry) => evidenceLabel(entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING),
  },
  { label: copy.source, value: (entry) => entry.current?.evidence.source ?? '' },
];

enum PrintedPart {
  COST_SHEET = 'costSheet',
  HISTORY = 'history',
}

const allParts: PrintedParts = { isCostSheetPrinted: true, isHistoryPrinted: true };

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
  const [printed, setPrinted] = useState<PrintedParts>(allParts);
  const exportPdf = async (form: FormData): Promise<boolean> => {
    setPrinted({
      isCostSheetPrinted: form.has(PrintedPart.COST_SHEET),
      isHistoryPrinted: form.has(PrintedPart.HISTORY),
    });
    await nextFrame();
    window.print();
    return true;
  };
  return (
    <article className="dossier">
      <header className="dossier-head">
        <div className="dossier-heading">
          <nav aria-label={copy.dossier} className="breadcrumb">
            <a href={groupLotsPath(view.lot.opportunity.groupId)}>{copy.lots}</a>
            <Icon kind={IconKind.CHEVRON_RIGHT} />
            <a href={lotPath(view.lot.opportunity.id)}>
              {lotNumberText(view.lot.opportunity.lot.sourceIdentifier)}
            </a>
            <Icon kind={IconKind.CHEVRON_RIGHT} />
            <span>{copy.dossier}</span>
          </nav>
          <h1 className="dossier-title">
            {copy.dossier} · {lotTitle(view.lot.opportunity.lot)}
          </h1>
          <p className="panel-note">
            {view.lot.opportunity.lot.neighborhood},{' '}
            {view.lot.opportunity.lot.city ?? copy.locationPending} -{' '}
            {view.lot.opportunity.lot.state}
          </p>
        </div>
        <div className="dossier-meta">
          <p>
            {copy.generatedBy} {view.generatedBy} · {formatDateTime(view.generatedAt)}
          </p>
          <p>{copy.breakEvenNote}</p>
          <FormDialog
            description={copy.exportDossierText}
            isSaving={false}
            onSubmit={exportPdf}
            problems={[]}
            submitLabel={copy.generatePdf}
            title={copy.exportDossier}
            triggerIcon={IconKind.FILE}
            triggerLabel={copy.exportDossier}
            triggerSize={ButtonSize.SMALL}
            triggerTone={ButtonTone.SECONDARY}
          >
            <CheckboxField
              isDefaultChecked={printed.isCostSheetPrinted}
              label={copy.includeCostSheet}
              name={PrintedPart.COST_SHEET}
            />
            <CheckboxField
              isDefaultChecked={printed.isHistoryPrinted}
              label={copy.includeHistory}
              name={PrintedPart.HISTORY}
            />
          </FormDialog>
        </div>
      </header>
      <VerdictPanel analysis={view.lot.analysis} />
      <ResultsPanel analysis={view.lot.analysis} />
      <div className="print-part" data-print={printed.isCostSheetPrinted ? undefined : 'hidden'}>
        <CostTable view={view.lot} />
      </div>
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
      <div className="print-part" data-print={printed.isHistoryPrinted ? undefined : 'hidden'}>
        <HistoryPanel view={view.lot} />
      </div>
    </article>
  );
}

function CostTable(props: DossierPartProps): ReactNode {
  const { analysis } = props.view;
  const lines: CostRow[] = analysis.scenario.costLines.map((line, index) => ({
    amountInCents: analysis.evaluation.result?.lineAmountsInCents[index] ?? null,
    evidence: line.evidence.evidenceClass,
    kind: line.kind,
    label: line.label,
  }));
  if (analysis.debtLine != null) {
    lines.push({
      amountInCents: analysis.debtLine.amountInCents,
      evidence: analysis.debtLine.evidence.evidenceClass,
      kind: analysis.debtLine.kind,
      label: copy.buyerDebts,
    });
  }
  return (
    <section className="panel">
      <h2>{copy.costSheet}</h2>
      <DataTable
        columns={costColumns}
        name="dossier-costs"
        rowKey={(line) => line.label}
        rows={lines}
      />
    </section>
  );
}

function FactsTable(props: DossierPartProps): ReactNode {
  return (
    <section className="panel">
      <h2>{copy.lotFacts}</h2>
      <DataTable
        columns={factColumns}
        name="dossier-facts"
        rowKey={(entry) => entry.field}
        rows={props.view.fields}
      />
    </section>
  );
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}

type CostRow = {
  amountInCents: number | null;
  evidence: EvidenceClass;
  kind: CostLineKind;
  label: string;
};

type PrintedParts = {
  isCostSheetPrinted: boolean;
  isHistoryPrinted: boolean;
};

type DossierPartProps = {
  view: LotPageView;
};

type DossierContentProps = {
  onLot: (lot: LotPageView) => void;
  view: DossierView;
};
