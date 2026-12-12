import type { ReactNode } from 'react';
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import '#source/client/design-system/reveal.css';

export function Reveal(props: RevealProps): ReactNode {
  return (
    <BaseCollapsible.Root
      className="reveal"
      data-sticky={props.isSticky === true ? 'true' : undefined}
      open={props.isShown}
    >
      <BaseCollapsible.Panel className="reveal-panel">
        <div className="reveal-body">
          <div className="reveal-content">{props.children}</div>
        </div>
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

type RevealProps = {
  readonly children: ReactNode;
  readonly isShown: boolean;
  readonly isSticky?: boolean | undefined;
};
