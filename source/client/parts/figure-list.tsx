import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';

export function FigureList(props: FigureListProps): JSX.Element {
  return (
    <dl class="figures">
      <For each={props.figures}>
        {(figure) => (
          <div class="figure-item">
            <dt>{figure.label}</dt>
            <dd data-tone={figure.tone ?? false}>{figure.value}</dd>
          </div>
        )}
      </For>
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
