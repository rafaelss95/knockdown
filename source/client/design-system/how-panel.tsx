import type { ReactNode } from 'react';
import { useId } from 'react';

export function HowPanel(props: HowPanelProps): ReactNode {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="panel">
      <h2 id={titleId}>{props.title}</h2>
      <ul className="how-list">
        {props.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  );
}

type HowPanelProps = {
  points: readonly string[];
  title: string;
};
