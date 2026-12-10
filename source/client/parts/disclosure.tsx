import type { ReactNode } from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';

export function Disclosure(props: DisclosureProps): ReactNode {
  return (
    <Collapsible.Root className="disclosure">
      <Collapsible.Trigger className="disclosure-trigger">
        <Icon kind={IconKind.CHEVRON_RIGHT} />
        {props.label}
      </Collapsible.Trigger>
      <Collapsible.Panel className="disclosure-panel">
        <div className="disclosure-body">{props.children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

type DisclosureProps = {
  children: ReactNode;
  label: string;
};
