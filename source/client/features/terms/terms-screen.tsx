import type { ReactNode } from 'react';
import { copy, termsSections } from '#source/client/copy';
import { TermsDocument } from '#source/client/features/terms/terms-document';
import { usePageTitle } from '#source/client/page-title';

export function TermsScreen(): ReactNode {
  usePageTitle(copy.terms);
  return (
    <TermsDocument
      sections={[
        ...termsSections,
        { isExample: true, text: copy.termsContact, title: copy.termsContactTitle },
      ]}
      title={copy.terms}
      updated={copy.termsUpdated}
    />
  );
}
