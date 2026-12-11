import type { ReactNode } from 'react';

export function Glossary(props: GlossaryProps): ReactNode {
  return (
    <dl className="glossary">
      {props.entries.map((entry) => (
        <div className="glossary-entry" key={entry.term}>
          <dt>{entry.term}</dt>
          <dd>{entry.definition}</dd>
        </div>
      ))}
    </dl>
  );
}

type GlossaryProps = {
  entries: readonly GlossaryEntry[];
};

type GlossaryEntry = {
  definition: string;
  term: string;
};
