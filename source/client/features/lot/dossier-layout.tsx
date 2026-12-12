import type { ReactNode } from 'react';
import type { DossierView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import { DocumentHeader } from '#source/client/design-system/document-sheet';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FileIcon } from '#source/client/design-system/icon';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { formatDateTime } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { groupLotsPath, lotPath } from '#source/client/paths';
import { lotNumberText } from '#source/client/texts/sentences';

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
        current: copy.dossier.title,
        steps: [
          { href: groupLotsPath(opportunity.groupId), label: copy.lot.title },
          { href: lotPath(opportunity.id), label: lotNumberText(lot.sourceIdentifier) },
        ],
      }}
      meta={
        <>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {copy.dossier.generatedBy} {props.view.generatedBy} ·{' '}
            {formatDateTime(props.view.generatedAt)}
          </Paragraph>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {copy.scenario.breakEvenNote}
          </Paragraph>
          <FormDialog
            description={copy.dossier.exportText}
            doneText={null}
            isSaving={false}
            onSubmit={props.onExport}
            problems={[]}
            route="export-dossier"
            submitLabel={copy.dossier.generatePdf}
            title={copy.dossier.export}
            triggerIcon={FileIcon}
            triggerLabel={copy.dossier.export}
            triggerLook={ButtonLook.SECONDARY}
            triggerSize={ButtonSize.SMALL}
          >
            <CheckboxField
              isDefaultChecked={props.printed.isCostSheetPrinted}
              label={copy.dossier.includeCostSheet}
              name={PrintedPart.COST_SHEET}
            />
            <CheckboxField
              isDefaultChecked={props.printed.isHistoryPrinted}
              label={copy.dossier.includeHistory}
              name={PrintedPart.HISTORY}
            />
          </FormDialog>
        </>
      }
      subtitle={`${lot.neighborhood}, ${lot.city ?? copy.lot.locationPending} - ${lot.state}`}
      title={`${copy.dossier.title} · ${lotTitle(lot)}`}
    />
  );
}

type DossierHeaderProps = {
  onExport: (form: FormData) => Promise<boolean>;
  printed: PrintedParts;
  view: DossierView;
};

export type PrintedParts = { isCostSheetPrinted: boolean; isHistoryPrinted: boolean };
