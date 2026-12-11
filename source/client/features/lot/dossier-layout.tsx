import type { ReactNode } from 'react';
import type { DossierView } from '#source/contract/api';
import { copy, lotNumberText } from '#source/client/copy';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import { DocumentHeader } from '#source/client/design-system/document-sheet';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { IconKind } from '#source/client/design-system/icon';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { formatDateTime } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { groupLotsPath, lotPath } from '#source/client/paths';

export enum PrintedPart {
  COST_SHEET = 'costSheet',
  HISTORY = 'history',
}

export function DossierHeader(props: DossierHeaderProps): ReactNode {
  const { opportunity } = props.view.lot;
  const { lot } = opportunity;
  return (
    <DocumentHeader
      breadcrumb={{
        current: copy.dossier,
        steps: [
          { href: groupLotsPath(opportunity.groupId), label: copy.lots },
          { href: lotPath(opportunity.id), label: lotNumberText(lot.sourceIdentifier) },
        ],
      }}
      meta={
        <>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.generatedBy} {props.view.generatedBy} · {formatDateTime(props.view.generatedAt)}
          </Paragraph>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.breakEvenNote}
          </Paragraph>
          <FormDialog
            description={copy.exportDossierText}
            doneText={null}
            isSaving={false}
            onSubmit={props.onExport}
            problems={[]}
            route="export-dossier"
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
        </>
      }
      subtitle={`${lot.neighborhood}, ${lot.city ?? copy.locationPending} - ${lot.state}`}
      title={`${copy.dossier} · ${lotTitle(lot)}`}
    />
  );
}

type DossierHeaderProps = {
  onExport: (form: FormData) => Promise<boolean>;
  printed: PrintedParts;
  view: DossierView;
};

export type PrintedParts = {
  isCostSheetPrinted: boolean;
  isHistoryPrinted: boolean;
};
