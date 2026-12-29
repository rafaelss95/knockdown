import type { ReactNode } from 'react';
import { lazy, useState } from 'react';
import type { LotPageView } from '#source/contract/api';
import { saveDocuments } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ButtonSize, RowButton, RowLink } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FileIcon, PenIcon } from '#source/client/design-system/icon';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { useViewAction } from '#source/client/features/common/view-action';
import { LotAnchor } from '#source/client/features/lot/lot-anchor';
import { formText } from '#source/client/forms';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';

const DocumentsFields = lazy(async () => {
  const { DocumentsFields: shown } = await import('#source/client/features/lot/documents-fields');
  return { default: shown };
});

export function DocumentsPanel(props: DocumentsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const [isEditing, setIsEditing] = useState(false);
  const { opportunity } = props.view;
  const openForm = (): void => {
    setIsEditing(true);
  };
  const documents = [
    { label: copy.lot.sourceLink, link: opportunity.lot.link, name: 'sourceLink' },
    { label: screenCopy.reading.noticeLink, link: opportunity.noticeLink, name: 'noticeLink' },
    {
      label: screenCopy.reading.recordLink,
      link: opportunity.propertyRecordLink,
      name: 'propertyRecordLink',
    },
  ] as const;
  return (
    <Panel anchorId={LotAnchor.DOCUMENTS} look={PanelLook.PLAIN} title={copy.common.documents}>
      <DocumentList documents={documents} onMissing={openForm} />
      <FormDialog
        doneText={copy.lot.linksSaved}
        isOpen={isEditing}
        isSaving={action.isSaving()}
        onOpenChange={setIsEditing}
        onSubmit={(form) =>
          action.run(() =>
            saveDocuments(opportunity.id, {
              noticeLink: formText(form, 'noticeLink'),
              propertyRecordLink: formText(form, 'propertyRecordLink'),
              sourceLink: formText(form, 'sourceLink'),
            }),
          )
        }
        problems={action.problems()}
        route={DialogName.LINKS}
        title={copy.lot.editLinks}
        triggerIcon={PenIcon}
        triggerLabel={copy.lot.editLinks}
        triggerSize={ButtonSize.SMALL}
      >
        <DocumentsFields documents={documents} />
      </FormDialog>
    </Panel>
  );
}

function DocumentList({ documents, onMissing }: DocumentListProps): ReactNode {
  return (
    <List.Root look={ListLook.DIVIDED}>
      {documents.map((document) => (
        <List.Item key={document.name}>
          {document.link.length > 0 ? (
            <RowLink href={document.link} icon={FileIcon} label={document.label} />
          ) : (
            <RowButton
              icon={FileIcon}
              label={document.label}
              note={copy.lot.linkPending}
              onClick={onMissing}
            />
          )}
        </List.Item>
      ))}
    </List.Root>
  );
}

type DocumentListProps = { documents: ReadonlyArray<LotDocument>; onMissing: () => void };

type DocumentsPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type LotDocument = { label: string; link: string; name: string };
