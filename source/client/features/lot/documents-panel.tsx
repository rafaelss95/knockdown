import type { ReactNode } from 'react';
import { useState } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDocuments } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { ButtonSize, RowButton, RowLink } from '#source/client/design-system/button.tsx';
import { LinkField } from '#source/client/design-system/fields/link-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { LotAnchor } from '#source/client/features/lot/lot-anchor.ts';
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
    <Panel anchorId={LotAnchor.DOCUMENTS} look={PanelStyle.PLAIN} title={copy.documents}>
      <List look={ListLook.DIVIDED}>
        {documents.map((document) => (
          <ListItem key={document.name}>
            {document.link.length > 0 ? (
              <RowLink href={document.link} icon={IconKind.FILE} label={document.label} />
            ) : (
              <RowButton
                icon={IconKind.FILE}
                label={document.label}
                note={copy.linkPending}
                onClick={() => setIsEditing(true)}
              />
            )}
          </ListItem>
        ))}
      </List>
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
    </Panel>
  );
}

type DocumentsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
