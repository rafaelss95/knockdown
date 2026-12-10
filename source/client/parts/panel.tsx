import type { JSX } from '@solidjs/web';
import { createUniqueId, Show } from 'solid-js';

export enum PanelStyle {
  FRAMED = 'framed',
  PLAIN = 'plain',
}

export function Panel(props: PanelProps): JSX.Element {
  const titleId = createUniqueId();
  return (
    <section
      aria-labelledby={titleId}
      class="panel"
      data-part={props.part}
      data-style={props.look === PanelStyle.FRAMED ? 'framed' : undefined}
    >
      <div class="panel-head">
        <h2 class={props.look === PanelStyle.FRAMED ? 'panel-title' : 'panel-label'} id={titleId}>
          {props.title}
        </h2>
        <Show when={props.note}>
          <span class="panel-note">{props.note}</span>
        </Show>
      </div>
      {props.children}
    </section>
  );
}

type PanelProps = {
  children: JSX.Element;
  look: PanelStyle;
  note?: JSX.Element;
  part?: string;
  title: string;
};
