import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { TermsDocument } from '#source/client/features/terms/terms-document';
import { formatCalendarDate } from '#source/client/format';
import { usePageTitle } from '#source/client/page-title';
import { termsSections } from '#source/client/texts/content';
import { termsUpdatedText } from '#source/client/texts/sentences';

const TERMS_UPDATED_ON = '2026-12-13';

export function TermsScreen(): ReactNode {
  usePageTitle(copy.terms.title);
  return (
    <TermsDocument
      sections={[
        ...termsSections,
        { isExample: true, text: copy.terms.contact, title: copy.terms.contactTitle },
      ]}
      title={copy.terms.title}
      updated={termsUpdatedText(formatCalendarDate(TERMS_UPDATED_ON))}
    />
  );
}
