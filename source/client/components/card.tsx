import type { JSX } from "@solidjs/web";

export function Card(props: CardProps): JSX.Element {
  return (
    <div class="card" data-surface={props.surface ? "true" : undefined}>
      {props.children}
    </div>
  );
}

type CardProps = {
  children?: JSX.Element;
  surface?: boolean;
};
