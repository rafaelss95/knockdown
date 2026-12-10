import type { ReactNode } from 'react';
import { useState } from 'react';
import { copy, vocabularyTerms } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { TextField, TextKind } from '#source/client/parts/fields.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';

export function VocabularyScreen(): ReactNode {
  const [search, setSearch] = useState('');
  usePageTitle(copy.vocabulary);
  const wanted = comparable(search.trim());
  const shown = vocabularyTerms.filter(
    (entry) => wanted.length === 0 || comparable(entry.term).includes(wanted),
  );
  return (
    <div className="vocabulary">
      <PageHeader subtitle={copy.vocabularySubtitle} title={copy.vocabulary} />
      <TextField
        isLabelHidden
        kind={TextKind.SEARCH}
        label={copy.searchTerm}
        onChange={setSearch}
        placeholder={copy.searchTerm}
        value={search}
      />
      {shown.length > 0 ? (
        <dl className="glossary">
          {shown.map((entry) => (
            <div className="glossary-entry" key={entry.term}>
              <dt>{entry.term}</dt>
              <dd>{entry.definition}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <EmptyState icon={IconKind.BOOK} title={copy.emptyTerms} tone={EmptyTone.QUIET} />
      )}
    </div>
  );
}

function comparable(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
