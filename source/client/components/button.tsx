import type { JSX } from "@solidjs/web";

export enum ButtonTone {
  PRIMARY = "primary",
  SECONDARY = "secondary",
}

export function Button(props: ButtonProps): JSX.Element {
  const busy = props.busy ?? false;
  const isSubmit = props.isSubmit ?? false;
  const tone = props.tone ?? ButtonTone.PRIMARY;
  if (props.href != null) {
    return (
      <a class="button" data-tone={tone} href={props.href}>
        {props.children}
      </a>
    );
  }
  return (
    <button
      aria-busy={busy ? "true" : undefined}
      class="button"
      data-tone={tone}
      disabled={busy || (props.disabled ?? false)}
      onClick={props.onClick}
      type={isSubmit ? "submit" : "button"}
    >
      {props.children}
    </button>
  );
}

type ButtonProps = {
  busy?: boolean;
  children?: JSX.Element;
  disabled?: boolean;
  href?: string;
  isSubmit?: boolean;
  onClick?: () => void;
  tone?: ButtonTone;
};
