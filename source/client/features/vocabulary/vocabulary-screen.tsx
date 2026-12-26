import type { ReactNode } from 'react';
import { useState } from 'react';
import { copy } from '#source/client/copy';
import { CenteredColumn } from '#source/client/design-system/centered-column';
import { EmptyState } from '#source/client/design-system/empty-state';
import { Glossary } from '#source/client/design-system/glossary';
import { BookIcon } from '#source/client/design-system/icon';
import { LiveSearchField } from '#source/client/design-system/live-search-field';
import { PageHeader } from '#source/client/design-system/page-header';
import { usePageTitle } from '#source/client/page-title';
import { vocabularyTerms } from '#source/client/texts/content';
import { textLimits, TextKind } from '#source/domain/field-limits';

const ACCENT_MARK_PATTERN = /\p{Diacritic}/gu;

export function VocabularyScreen(): ReactNode {
  const [search, setSearch] = useState('');
  usePageTitle(copy.vocabulary.title);
  const wanted = comparable(search.trim());
  const shown = vocabularyTerms.filter(
    (entry) => wanted.length === 0 || comparable(entry.term).includes(wanted),
  );
  return (
    <CenteredColumn>
      <PageHeader subtitle={copy.vocabulary.subtitle} title={copy.vocabulary.title} />
      <LiveSearchField
        isLabelHidden
        label={copy.vocabulary.search}
        maximumLength={textLimits[TextKind.LINE].maximumLength}
        onChange={setSearch}
        placeholder={copy.vocabulary.search}
        value={search}
      />
      {shown.length > 0 ? (
        <Glossary entries={shown} />
      ) : (
        <EmptyState icon={BookIcon} title={copy.vocabulary.empty} />
      )}
    </CenteredColumn>
  );
}

function comparable(text: string): string {
  return text.normalize('NFD').replaceAll(ACCENT_MARK_PATTERN, '').toLowerCase();
}
