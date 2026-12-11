import type { ReactNode } from 'react';
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function Collapsible(props: CollapsibleProps): ReactNode {
  return (
    <BaseCollapsible.Root className="collapsible">
      <BaseCollapsible.Trigger className="collapsible-trigger">
        <Icon kind={IconKind.CHEVRON_RIGHT} />
        {props.label}
      </BaseCollapsible.Trigger>
      <BaseCollapsible.Panel className="collapsible-panel">
        <Box look={BoxLook.COLLAPSIBLE_BODY}>{props.children}</Box>
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

type CollapsibleProps = {
  children: ReactNode;
  label: string;
};
