import type { ReactNode } from 'react';

export function SplitLayout(props: SplitLayoutProps): ReactNode {
  return (
    <div className="lot-columns">
      <div className="lot-main">{props.main}</div>
      <aside aria-label={props.sideLabel} className="lot-side">
        {props.side}
      </aside>
    </div>
  );
}

type SplitLayoutProps = {
  main: ReactNode;
  side: ReactNode;
  sideLabel: string;
};
