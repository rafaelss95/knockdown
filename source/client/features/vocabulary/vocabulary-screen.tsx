import type { ReactNode } from 'react';
import { useState } from 'react';
import { copy, vocabularyTerms } from '#source/client/copy.ts';
import { CenteredColumn } from '#source/client/design-system/centered-column.tsx';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state.tsx';
import { LiveSearchField } from '#source/client/design-system/fields/live-search-field.tsx';
import { Glossary } from '#source/client/design-system/glossary.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { usePageTitle } from '#source/client/page-title.ts';

export function VocabularyScreen(): ReactNode {
  const [search, setSearch] = useState('');
  usePageTitle(copy.vocabulary);
  const wanted = comparable(search.trim());
  const shown = vocabularyTerms.filter(
    (entry) => wanted.length === 0 || comparable(entry.term).includes(wanted),
  );
  return (
    <CenteredColumn>
      <PageHeader subtitle={copy.vocabularySubtitle} title={copy.vocabulary} />
      <LiveSearchField
        isLabelHidden
        label={copy.searchTerm}
        onChange={setSearch}
        placeholder={copy.searchTerm}
        value={search}
      />
      {shown.length > 0 ? (
        <Glossary entries={shown} />
      ) : (
        <EmptyState icon={IconKind.BOOK} title={copy.emptyTerms} tone={EmptyTone.QUIET} />
      )}
    </CenteredColumn>
  );
}

function comparable(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
