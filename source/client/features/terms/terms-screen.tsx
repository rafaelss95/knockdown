import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { TermsDocument } from '#source/client/features/terms/terms-document';
import { usePageTitle } from '#source/client/page-title';
import { termsSections } from '#source/client/texts/content';

export function TermsScreen(): ReactNode {
  usePageTitle(copy.terms.title);
  return (
    <TermsDocument
      sections={[
        ...termsSections,
        { isExample: true, text: copy.terms.contact, title: copy.terms.contactTitle },
      ]}
      title={copy.terms.title}
      updated={copy.terms.updated}
    />
  );
}
