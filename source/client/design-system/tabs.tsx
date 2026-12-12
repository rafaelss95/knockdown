import type { ReactNode } from 'react';
import { contentKey } from '#source/client/keys';
import '#source/client/design-system/tabs.css';

export function Tabs<T extends string>(props: TabsProps<T>): ReactNode {
  return (
    <div aria-label={props.label} className="tabs" role="tablist">
      {props.tabs.map((tab) => (
        <button
          aria-selected={tab.value === props.value ? 'true' : 'false'}
          className="tab-button"
          key={contentKey(tab)}
          onClick={() => props.onChoose(tab.value)}
          role="tab"
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

type TabsProps<T extends string> = {
  readonly label: string;
  readonly onChoose: (value: T) => void;
  readonly tabs: readonly TabItem<T>[];
  readonly value: T;
};

type TabItem<T extends string> = { readonly label: string; readonly value: T };
