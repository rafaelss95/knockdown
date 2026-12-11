import type { ReactNode } from 'react';

export function TermsDocument(props: TermsDocumentProps): ReactNode {
  return (
    <article className="terms">
      <header className="terms-head">
        <h1 className="page-title">{props.title}</h1>
        <p className="panel-note" data-example="true">
          {props.updated}
        </p>
      </header>
      {props.sections.map((section) => (
        <section className="terms-section" key={section.title}>
          <h2 className="terms-title">{section.title}</h2>
          <p className="terms-text" data-example={section.isExample === true ? 'true' : undefined}>
            {section.text}
          </p>
        </section>
      ))}
    </article>
  );
}

type TermsDocumentProps = {
  sections: readonly TermsSection[];
  title: string;
  updated: string;
};

type TermsSection = {
  isExample?: boolean | undefined;
  text: string;
  title: string;
};
