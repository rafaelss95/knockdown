import type { JSX } from "@solidjs/web";

export enum BadgeTone {
  GOLD = "gold",
  GREEN = "green",
  LOSS = "loss",
  NEUTRAL = "neutral",
  PROFIT = "profit",
  RED = "red",
  ROLE = "role",
  WARNING = "warning",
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
