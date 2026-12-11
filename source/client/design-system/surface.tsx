import type { ReactNode } from 'react';

export function Surface(props: SurfaceProps): ReactNode {
  return (
    <section
      aria-label={props.label}
      aria-labelledby={props.labelledBy}
      className="panel"
      data-style={props.isFramed === true ? 'framed' : undefined}
    >
      {props.children}
    </section>
  );
}

type SurfaceProps = {
  children: ReactNode;
  isFramed?: boolean | undefined;
  label?: string | undefined;
  labelledBy?: string | undefined;
};
