import type { ReactNode } from 'react';
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/collapsible.css';

export function Collapsible(props: CollapsibleProps): ReactNode {
  return (
    <BaseCollapsible.Root className="collapsible">
      <BaseCollapsible.Trigger className="collapsible-trigger">
        <ChevronRightIcon />
        {props.label}
      </BaseCollapsible.Trigger>
      <BaseCollapsible.Panel className="collapsible-panel">
        <div className="collapsible-body">{props.children}</div>
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

type CollapsibleProps = { readonly children: ReactNode; readonly label: string };
