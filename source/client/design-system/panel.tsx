import type { ReactNode } from 'react';
import { useId } from 'react';

export enum PanelStyle {
  FRAMED = 'framed',
  PLAIN = 'plain',
}

export function Panel(props: PanelProps): ReactNode {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="panel"
      data-part={props.part}
      data-style={props.look === PanelStyle.FRAMED ? 'framed' : undefined}
    >
      <div className="panel-head">
        <h2
          className={props.look === PanelStyle.FRAMED ? 'panel-title' : 'panel-label'}
          id={titleId}
        >
          {props.title}
        </h2>
        {props.note ? <span className="panel-note">{props.note}</span> : null}
      </div>
      {props.children}
    </section>
  );
}

type PanelProps = {
  children: ReactNode;
  look: PanelStyle;
  note?: ReactNode;
  part?: string;
  title: string;
};
