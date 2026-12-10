import type { ReactNode } from 'react';
import { contentKey } from '#source/client/keys.ts';

export function Tabs<T extends string>(props: TabsProps<T>): ReactNode {
  return (
    <div aria-label={props.label} className="tabs" role="tablist">
      {props.tabs.map((tab) => (
        <button
          key={contentKey(tab)}
          aria-selected={tab.value === props.value ? 'true' : 'false'}
          className="tab-button"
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
  label: string;
  onChoose: (value: T) => void;
  tabs: readonly TabItem<T>[];
  value: T;
};

type TabItem<T extends string> = {
  label: string;
  value: T;
};
