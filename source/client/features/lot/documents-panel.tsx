import type { ReactNode } from 'react';
import { useState } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDocuments } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { ButtonSize, RowButton } from '#source/client/design-system/button.tsx';
import { LinkField } from '#source/client/design-system/fields/link-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formText } from '#source/client/forms.ts';

export function DocumentsPanel(props: DocumentsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const [isEditing, setIsEditing] = useState(false);
  const { opportunity } = props.view;
  const documents = [
    { label: copy.sourceLink, link: opportunity.lot.link, name: 'sourceLink' },
    { label: copy.noticeLink, link: opportunity.noticeLink, name: 'noticeLink' },
    {
      label: copy.propertyRecordLink,
      link: opportunity.propertyRecordLink,
      name: 'propertyRecordLink',
    },
  ] as const;
  return (
    <section aria-labelledby="documents-title" className="panel">
      <h2 id="documents-title">{copy.documents}</h2>
      <ul className="document-list">
        {documents.map((document) => (
          <li className="document-row" key={document.name}>
            {document.link.length > 0 ? (
              <a className="document-open" href={document.link} rel="noreferrer" target="_blank">
                <Icon kind={IconKind.FILE} />
                <span className="document-name">{document.label}</span>
                <Icon kind={IconKind.ARROW_UP_RIGHT} />
              </a>
            ) : (
              <RowButton onClick={() => setIsEditing(true)}>
                <Icon kind={IconKind.FILE} />
                <span className="document-name">{document.label}</span>
                <span className="document-pending">{copy.linkPending}</span>
              </RowButton>
            )}
          </li>
        ))}
      </ul>
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () =>
            saveDocuments(opportunity.id, {
              noticeLink: formText(form, 'noticeLink'),
              propertyRecordLink: formText(form, 'propertyRecordLink'),
              sourceLink: formText(form, 'sourceLink'),
            }),
          )
        }
        isOpen={isEditing}
        onOpenChange={setIsEditing}
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.editLinks}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.editLinks}
        triggerSize={ButtonSize.SMALL}
      >
        {documents.map((document) => (
          <LinkField
            defaultValue={document.link}
            hint={copy.documentLinkHint}
            key={document.name}
            label={document.label}
            name={document.name}
          />
        ))}
      </FormDialog>
    </section>
  );
}

type DocumentsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
