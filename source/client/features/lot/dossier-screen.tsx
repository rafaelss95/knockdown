import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/design-system/data-table.tsx';
import type { PrintedParts } from '#source/client/features/lot/dossier-layout.tsx';
import type { DossierView, LotPageView } from '#source/contract/api.ts';
import type { CostLineKind } from '#source/domain/cost-line.ts';
import type { FieldView } from '#source/domain/lot-evidence.ts';
import { loadDossier } from '#source/client/api/lots.ts';
import { copy, costKindLabel, evidenceLabel, lotFieldLabel } from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { DataTable } from '#source/client/design-system/data-table.tsx';
import { Loaded } from '#source/client/design-system/loaded.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { TitledPanel } from '#source/client/design-system/titled-panel.tsx';
import { ChecklistPanel } from '#source/client/features/lot/checklist-panel.tsx';
import { DebtsSummary } from '#source/client/features/lot/debts-panel.tsx';
import {
  DossierDocument,
  DossierHeader,
  PrintedPart,
  PrintPart,
} from '#source/client/features/lot/dossier-layout.tsx';
import { fieldValueText } from '#source/client/features/lot/lot-facts.tsx';
import { HistoryPanel } from '#source/client/features/lot/lot-records.tsx';
import { ResultsPanel } from '#source/client/features/lot/results-panel.tsx';
import { ReviewsSummary } from '#source/client/features/lot/reviews-panel.tsx';
import { SaleTermsFigures } from '#source/client/features/lot/sale-terms-panel.tsx';
import { TasksPanel } from '#source/client/features/lot/tasks-panel.tsx';
import { VerdictPanel } from '#source/client/features/lot/verdict-panel.tsx';
import { formatMoney } from '#source/client/format.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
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
    <DossierDocument>
      <DossierHeader onExport={exportPdf} printed={printed} view={view} />
      <VerdictPanel analysis={view.lot.analysis} />
      <ResultsPanel analysis={view.lot.analysis} />
      <PrintPart isHidden={!printed.isCostSheetPrinted}>
        <CostTable view={view.lot} />
      </PrintPart>
      <TitledPanel title={copy.saleTerms}>
        <SaleTermsFigures terms={view.lot.saleTerms} />
      </TitledPanel>
      <FactsTable view={view.lot} />
      <TasksPanel view={view.lot} />
      <ChecklistPanel onView={props.onLot} view={view.lot} />
      <TitledPanel title={copy.debtList}>
        <DebtsSummary onRemove={null} view={view.lot} />
      </TitledPanel>
      <TitledPanel title={copy.professionalReviews}>
        <ReviewsSummary view={view.lot} />
      </TitledPanel>
      <PrintPart isHidden={!printed.isHistoryPrinted}>
        <HistoryPanel view={view.lot} />
      </PrintPart>
    </DossierDocument>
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
    <TitledPanel title={copy.costSheet}>
      <DataTable
        columns={costColumns}
        name="dossier-costs"
        rowKey={(line) => line.label}
        rows={lines}
      />
    </TitledPanel>
  );
}

function FactsTable(props: DossierPartProps): ReactNode {
  return (
    <TitledPanel title={copy.lotFacts}>
      <DataTable
        columns={factColumns}
        name="dossier-facts"
        rowKey={(entry) => entry.field}
        rows={props.view.fields}
      />
    </TitledPanel>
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

type DossierPartProps = {
  view: LotPageView;
};

type DossierContentProps = {
  onLot: (lot: LotPageView) => void;
  view: DossierView;
};
