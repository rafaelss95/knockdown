import type { ReactNode } from 'react';
import { copy, termsSections } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';

export function TermsScreen(): ReactNode {
  usePageTitle(copy.terms);
  return (
    <article className="terms">
      <header className="terms-head">
        <h1 className="page-title">{copy.terms}</h1>
        <p className="panel-note" data-example="true">
          {copy.termsUpdated}
        </p>
      </header>
      {termsSections.map((section) => (
        <section className="terms-section" key={section.title}>
          <h2 className="terms-title">{section.title}</h2>
          <p className="terms-text">{section.text}</p>
        </section>
      ))}
      <section className="terms-section">
        <h2 className="terms-title">{copy.termsContactTitle}</h2>
        <p className="terms-text" data-example="true">
          {copy.termsContact}
        </p>
      </section>
    </article>
  );
}
