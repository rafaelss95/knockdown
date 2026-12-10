import type { JSX } from "@solidjs/web";

export enum BadgeTone {
  GOLD = "gold",
  GREEN = "green",
  NEUTRAL = "neutral",
  RED = "red",
  ROLE = "role",
}

export function Badge(props: BadgeProps): JSX.Element {
  return (
    <span class="badge" data-tone={props.tone ?? BadgeTone.NEUTRAL}>
      {props.children}
    </span>
  );
}

type BadgeProps = {
  children?: JSX.Element;
  tone?: BadgeTone;
};
