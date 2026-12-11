import type { ReactNode } from 'react';
import { copy, termsSections } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { TermsDocument } from '#source/client/parts/terms-document.tsx';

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
