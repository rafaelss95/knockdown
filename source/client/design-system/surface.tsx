import type { ReactNode } from 'react';

export function Surface(props: SurfaceProps): ReactNode {
  return (
    <section aria-label={props.label} className="panel">
      {props.children}
    </section>
  );
}

type SurfaceProps = {
  children: ReactNode;
  label: string;
};
