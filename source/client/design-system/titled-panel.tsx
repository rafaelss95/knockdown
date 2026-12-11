import type { ReactNode } from 'react';
import { useId } from 'react';

export function TitledPanel(props: TitledPanelProps): ReactNode {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="panel">
      <h2 id={titleId}>{props.title}</h2>
      {props.children}
    </section>
  );
}

type TitledPanelProps = {
  children: ReactNode;
  title: string;
};
