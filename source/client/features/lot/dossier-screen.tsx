import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { PrintedParts } from '#source/client/features/lot/dossier-layout';
import type { DossierView, LotPageView } from '#source/contract/api';
import type { CostLineKind } from '#source/domain/cost-line';
import type { FieldView } from '#source/domain/lot-evidence';
import { loadDossier } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import { DataView } from '#source/client/design-system/data-view';
import { DocumentSheet, PrintSection } from '#source/client/design-system/document-sheet';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { ChecklistPanel } from '#source/client/features/lot/checklist-panel';
import { DebtsSummary } from '#source/client/features/lot/debts-panel';
import { DossierHeader, PrintedPart } from '#source/client/features/lot/dossier-layout';
import { fieldValueText } from '#source/client/features/lot/lot-facts';
import { HistoryPanel } from '#source/client/features/lot/lot-records';
import { ResultsPanel } from '#source/client/features/lot/results-panel';
import { ReviewsSummary } from '#source/client/features/lot/reviews-panel';
import { SaleTermsFigures } from '#source/client/features/lot/sale-terms-panel';
import { TasksPanel } from '#source/client/features/lot/tasks-panel';
import { VerdictPanel } from '#source/client/features/lot/verdict-panel';
import { formatMoney } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { costKindLabel, evidenceLabel, lotFieldLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { EvidenceClass } from '#source/domain/evidence';

const costColumns = [
  { label: screenCopy.scenario.metric, value: (line): string => line.label },
  { label: screenCopy.scenario.formula, value: (line): string => costKindLabel(line.kind) },
  { label: screenCopy.review.evidence, value: (line): string => evidenceLabel(line.evidence) },
  {
    isNumeric: true,
    label: copy.common.result,
    value: (line): string => formatMoney(line.amountInCents),
  },
] as const satisfies ReadonlyArray<DataColumn<CostRow>>;
const factColumns = [
  { label: copy.common.label, value: (entry): string => lotFieldLabel(entry.field) },
  {
    label: copy.common.value,
    value: (entry): string => fieldValueText(entry.field, entry.current?.value ?? null),
  },
  {
    label: screenCopy.review.evidence,
    value: (entry): string =>
      evidenceLabel(entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING),
  },
  { label: copy.lot.source, value: (entry): string => entry.current?.evidence.source ?? '' },
] as const satisfies ReadonlyArray<DataColumn<FieldView>>;
const allParts: PrintedParts = { isCostSheetPrinted: true, isHistoryPrinted: true };

export function DossierScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params.opportunityId ?? '';
  const loaded = useLoadedView(() => loadDossier(opportunityId), opportunityId);
  usePageTitle(screenCopy.dossier.title);
  useCurrentGroup(loaded.view?.lot.opportunity.groupId ?? null);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => (
        <DossierContent
          onLot={(lot) => {
            loaded.show({ ...view, lot });
          }}
          view={view}
        />
      )}
    </LoadedScreen>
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
    print();
    return true;
  };
  return (
    <DocumentSheet>
      <DossierHeader onExport={exportPdf} printed={printed} view={view} />
      <VerdictPanel analysis={view.lot.analysis} />
      <ResultsPanel analysis={view.lot.analysis} />
      <PrintSection isHidden={!printed.isCostSheetPrinted}>
        <CostTable view={view.lot} />
      </PrintSection>
      <Panel look={PanelLook.PLAIN} title={screenCopy.saleTerms.title}>
        <SaleTermsFigures terms={view.lot.saleTerms} />
      </Panel>
      <FactsTable view={view.lot} />
      <TasksPanel view={view.lot} />
      <ChecklistPanel onView={props.onLot} view={view.lot} />
      <Panel look={PanelLook.PLAIN} title={screenCopy.debt.title}>
        <DebtsSummary onRemove={null} view={view.lot} />
      </Panel>
      <Panel look={PanelLook.PLAIN} title={screenCopy.review.title}>
        <ReviewsSummary view={view.lot} />
      </Panel>
      <PrintSection isHidden={!printed.isHistoryPrinted}>
        <HistoryPanel view={view.lot} />
      </PrintSection>
    </DocumentSheet>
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
      label: screenCopy.debt.buyerTitle,
    });
  }
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.cost.sheet}>
      <DataView
        columns={costColumns}
        name="dossier-costs"
        rowKey={(line) => line.label}
        rows={lines}
      />
    </Panel>
  );
}

function FactsTable(props: DossierPartProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={copy.lot.facts}>
      <DataView
        columns={factColumns}
        name="dossier-facts"
        rowKey={(entry) => entry.field}
        rows={props.view.analysis.fields}
      />
    </Panel>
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

type DossierPartProps = { view: LotPageView };

type DossierContentProps = { onLot: (lot: LotPageView) => void; view: DossierView };
