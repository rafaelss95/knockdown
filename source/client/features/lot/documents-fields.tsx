import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { LinkField } from '#source/client/design-system/link-field';

export function DocumentsFields(props: DocumentsFieldsProps): ReactNode {
  return (
    <>
      {props.documents.map((document) => (
        <LinkField
          defaultValue={document.link}
          hint={copy.common.documentLinkHint}
          key={document.name}
          label={document.label}
          name={document.name}
        />
      ))}
    </>
  );
}

type DocumentLink = { readonly label: string; readonly link: string; readonly name: string };

type DocumentsFieldsProps = { readonly documents: readonly DocumentLink[] };
