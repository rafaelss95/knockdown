import type { ReactNode } from 'react';
import { contentKey } from '#source/client/keys.ts';

export function FigureList(props: FigureListProps): ReactNode {
  return (
    <dl className="figures">
      {props.figures.map((figure) => (
        <div key={contentKey(figure)} className="figure-item">
          <dt>{figure.label}</dt>
          <dd data-tone={figure.tone ?? false}>{figure.value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Figure = {
  label: string;
  tone?: string | null;
  value: string;
};

type FigureListProps = {
  figures: readonly Figure[];
};
