import type { ReactNode } from 'react';
import { copy, termsSections } from '#source/client/copy.ts';
import { TermsDocument } from '#source/client/features/terms/terms-document.tsx';
import { usePageTitle } from '#source/client/page-title.ts';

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
