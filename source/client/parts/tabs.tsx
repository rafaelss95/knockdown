import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';

export function Tabs<T extends string>(props: TabsProps<T>): JSX.Element {
  return (
    <div aria-label={props.label} class="tabs" role="tablist">
      <For each={props.tabs}>
        {(tab) => (
          <button
            aria-selected={tab.value === props.value ? 'true' : 'false'}
            class="tab-button"
            onClick={() => props.onChoose(tab.value)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        )}
      </For>
    </div>
  );
}

type TabsProps<T extends string> = {
  label: string;
  onChoose: (value: T) => void;
  tabs: readonly TabItem<T>[];
  value: T;
};

type TabItem<T extends string> = {
  label: string;
  value: T;
};
