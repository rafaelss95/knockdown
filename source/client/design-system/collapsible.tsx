import type { ReactNode } from 'react';
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function Collapsible(props: CollapsibleProps): ReactNode {
  return (
    <BaseCollapsible.Root className="collapsible">
      <BaseCollapsible.Trigger className="collapsible-trigger">
        <Icon kind={IconKind.CHEVRON_RIGHT} />
        {props.label}
      </BaseCollapsible.Trigger>
      <BaseCollapsible.Panel className="collapsible-panel">
        <div className="collapsible-body">{props.children}</div>
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

type CollapsibleProps = {
  children: ReactNode;
  label: string;
};
