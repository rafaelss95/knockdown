import type { JSX } from "@solidjs/web";

export enum IconName {
  ARROW_RIGHT = "arrow-right",
  BOOK = "book",
  CHEVRON_DOWN = "chevron-down",
  CIRCLE_DASHED = "circle-dashed",
  CIRCLE_X = "circle-x",
  CLOSE = "close",
  HAMMER = "hammer",
  MENU = "menu",
  PLUS = "plus",
  TRENDING_DOWN = "trending-down",
  TRIANGLE_ALERT = "triangle-alert",
}

const paths: Readonly<Record<IconName, JSX.Element>> = {
  [IconName.ARROW_RIGHT]: (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  [IconName.BOOK]: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  [IconName.CHEVRON_DOWN]: <path d="m6 9 6 6 6-6" />,
  [IconName.CIRCLE_DASHED]: (
    <>
      <path d="M10.1 2.18a10 10 0 0 1 3.8 0" />
      <path d="M13.9 21.82a10 10 0 0 0 3.8 0" />
      <path d="M17.61 3.72a10 10 0 0 1 2.69 2.7" />
      <path d="M2.18 13.9a10 10 0 0 0 0 3.8" />
      <path d="M20.28 17.61a10 10 0 0 1-2.7 2.69" />
      <path d="M4.38 4.38a10 10 0 0 1 2.7-2.69" />
      <path d="M21.82 10.1a10 10 0 0 0 0-3.8" />
      <path d="M3.72 6.39a10 10 0 0 0-2.69 2.7" />
    </>
  ),
  [IconName.CIRCLE_X]: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </>
  ),
  [IconName.CLOSE]: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  [IconName.HAMMER]: (
    <>
      <path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9" />
      <path d="m18 15 4-4" />
      <path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5" />
    </>
  ),
  [IconName.MENU]: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  [IconName.PLUS]: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  [IconName.TRENDING_DOWN]: (
    <>
      <path d="m22 17-8.5-8.5-5 5L2 7" />
      <path d="M16 17h6v-6" />
    </>
  ),
  [IconName.TRIANGLE_ALERT]: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
};

export function Icon(props: IconProps): JSX.Element {
  return (
    <svg aria-hidden="true" class={`icon ${props.class ?? ""}`} viewBox="0 0 24 24">
      {paths[props.name]}
    </svg>
  );
}

type IconProps = {
  class?: string;
  name: IconName;
};
