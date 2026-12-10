import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDocuments } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { formText } from '#source/client/forms.ts';
import { ButtonSize } from '#source/client/parts/button.tsx';
import { TextField, TextKind } from '#source/client/parts/fields.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Tooltip } from '#source/client/parts/tooltip.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';

export function DocumentsPanel(props: DocumentsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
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
            <Icon kind={IconKind.FILE} />
            <span className="document-name">{document.label}</span>
            {document.link.length > 0 ? (
              <Tooltip label={document.label}>
                <a
                  aria-label={document.label}
                  className="document-link"
                  href={document.link}
                  rel="noreferrer"
                  target="_blank"
                >
                  <Icon kind={IconKind.ARROW_UP_RIGHT} />
                </a>
              </Tooltip>
            ) : (
              <span className="document-pending">{copy.linkPending}</span>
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
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.documents}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.editLinks}
        triggerSize={ButtonSize.SMALL}
      >
        {documents.map((document) => (
          <TextField
            defaultValue={document.link}
            key={document.name}
            kind={TextKind.URL}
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
