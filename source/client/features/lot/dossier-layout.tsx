import type { ReactNode } from 'react';
import type { DossierView } from '#source/contract/api.ts';
import { copy, lotNumberText } from '#source/client/copy.ts';
import { ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { DocumentHeader } from '#source/client/design-system/document-sheet.tsx';
import { CheckboxField } from '#source/client/design-system/fields/checkbox-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatDateTime } from '#source/client/format.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { groupLotsPath, lotPath } from '#source/client/paths.ts';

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
