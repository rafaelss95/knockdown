import type { ReactNode } from 'react';
import type { DossierView } from '#source/contract/api.ts';
import { copy, lotNumberText } from '#source/client/copy.ts';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { CheckboxField } from '#source/client/design-system/fields/checkbox-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { formatDateTime } from '#source/client/format.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { groupLotsPath, lotPath } from '#source/client/paths.ts';

export enum PrintedPart {
  COST_SHEET = 'costSheet',
  HISTORY = 'history',
}

export function DossierDocument(props: ChildrenProps): ReactNode {
  return <article className="dossier">{props.children}</article>;
}

export function PrintPart(props: PrintPartProps): ReactNode {
  return (
    <div className="print-part" data-print={props.isHidden ? 'hidden' : undefined}>
      {props.children}
    </div>
  );
}

export function DossierHeader(props: DossierHeaderProps): ReactNode {
  return (
    <header className="dossier-head">
      <div className="dossier-heading">
        <nav aria-label={copy.dossier} className="breadcrumb">
          <a href={groupLotsPath(props.view.lot.opportunity.groupId)}>{copy.lots}</a>
          <Icon kind={IconKind.CHEVRON_RIGHT} />
          <a href={lotPath(props.view.lot.opportunity.id)}>
            {lotNumberText(props.view.lot.opportunity.lot.sourceIdentifier)}
          </a>
          <Icon kind={IconKind.CHEVRON_RIGHT} />
          <span>{copy.dossier}</span>
        </nav>
        <h1 className="dossier-title">
          {copy.dossier} · {lotTitle(props.view.lot.opportunity.lot)}
        </h1>
        <p className="panel-note">
          {props.view.lot.opportunity.lot.neighborhood},{' '}
          {props.view.lot.opportunity.lot.city ?? copy.locationPending} -{' '}
          {props.view.lot.opportunity.lot.state}
        </p>
      </div>
      <div className="dossier-meta">
        <p>
          {copy.generatedBy} {props.view.generatedBy} · {formatDateTime(props.view.generatedAt)}
        </p>
        <p>{copy.breakEvenNote}</p>
        <FormDialog
          description={copy.exportDossierText}
          isSaving={false}
          onSubmit={props.onExport}
          problems={[]}
          submitLabel={copy.generatePdf}
          title={copy.exportDossier}
          triggerIcon={IconKind.FILE}
          triggerLabel={copy.exportDossier}
          triggerSize={ButtonSize.SMALL}
          triggerTone={ButtonTone.SECONDARY}
        >
          <CheckboxField
            isDefaultChecked={props.printed.isCostSheetPrinted}
            label={copy.includeCostSheet}
            name={PrintedPart.COST_SHEET}
          />
          <CheckboxField
            isDefaultChecked={props.printed.isHistoryPrinted}
            label={copy.includeHistory}
            name={PrintedPart.HISTORY}
          />
        </FormDialog>
      </div>
    </header>
  );
}

type ChildrenProps = {
  children: ReactNode;
};

type DossierHeaderProps = {
  onExport: (form: FormData) => Promise<boolean>;
  printed: PrintedParts;
  view: DossierView;
};

export type PrintedParts = {
  isCostSheetPrinted: boolean;
  isHistoryPrinted: boolean;
};

type PrintPartProps = {
  children: ReactNode;
  isHidden: boolean;
};
