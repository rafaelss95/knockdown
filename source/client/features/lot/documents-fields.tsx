import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { LinkField } from '#source/client/design-system/link-field';
import { textLimits, TextKind } from '#source/domain/field-limits';

export function DocumentsFields(props: DocumentsFieldsProps): ReactNode {
  return (
    <>
      {props.documents.map((document) => (
        <LinkField
          defaultValue={document.link}
          hint={copy.common.documentLinkHint}
          key={document.name}
          label={document.label}
          maximumLength={textLimits[TextKind.LINK].maximumLength}
          name={document.name}
        />
      ))}
    </>
  );
}

type DocumentLink = { label: string; link: string; name: string };

type DocumentsFieldsProps = { documents: ReadonlyArray<DocumentLink> };
