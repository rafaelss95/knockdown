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
import { screenCopy } from '#source/client/texts/screen-copy';
import { lotNumberText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';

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
        current: screenCopy.dossier.title,
        steps: [
          { href: groupLotsPath(opportunity.groupId), label: copy.lot.title },
          { href: lotPath(opportunity.id), label: lotNumberText(lot.sourceIdentifier) },
        ],
      }}
      meta={
        <>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {screenCopy.dossier.generatedBy} {props.view.generatedBy} ·{' '}
            {formatDateTime(props.view.generatedAt)}
          </Paragraph>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {screenCopy.scenario.breakEvenNote}
          </Paragraph>
          <FormDialog
            description={screenCopy.dossier.exportText}
            doneText={null}
            isSaving={false}
            onSubmit={props.onExport}
            problems={[]}
            route={DialogName.EXPORT_DOSSIER}
            submitLabel={screenCopy.dossier.generatePdf}
            title={screenCopy.dossier.export}
            triggerIcon={FileIcon}
            triggerLabel={screenCopy.dossier.export}
            triggerLook={ButtonLook.SECONDARY}
            triggerSize={ButtonSize.SMALL}
          >
            <PartChoices printed={props.printed} />
          </FormDialog>
        </>
      }
      subtitle={`${lot.neighborhood}, ${lot.city ?? copy.lot.locationPending} - ${lot.state}`}
      title={`${screenCopy.dossier.title} · ${lotTitle(lot)}`}
    />
  );
}

function PartChoices({ printed }: PartChoicesProps): ReactNode {
  return (
    <>
      <CheckboxField
        isDefaultChecked={printed.isCostSheetPrinted}
        label={screenCopy.dossier.includeCostSheet}
        name={PrintedPart.COST_SHEET}
      />
      <CheckboxField
        isDefaultChecked={printed.isHistoryPrinted}
        label={screenCopy.dossier.includeHistory}
        name={PrintedPart.HISTORY}
      />
    </>
  );
}

type DossierHeaderProps = {
  onExport: (form: FormData) => Promise<boolean>;
  printed: PrintedParts;
  view: DossierView;
};

type PartChoicesProps = { printed: PrintedParts };

export type PrintedParts = { isCostSheetPrinted: boolean; isHistoryPrinted: boolean };
