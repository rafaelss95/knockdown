import type { ReactNode } from 'react';
import { createElement } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import '#source/client/design-system/surface.css';

export enum SurfaceElement {
  DIV = 'div',
  SECTION = 'section',
  SPAN = 'span',
}

export enum SurfaceLook {
  CARD = 'card',
  FLOATING = 'floating',
  FRAMED = 'framed',
  NOTICE = 'notice',
  OUTLINE = 'outline',
  PANEL = 'panel',
  RAIL = 'rail',
  TILE = 'tile',
}

export function Surface(props: SurfaceProps): ReactNode {
  return createElement(
    props.element ?? SurfaceElement.SECTION,
    {
      'aria-label': props.label,
      'aria-labelledby': props.labelledBy,
      className: 'surface',
      'data-look': props.look ?? SurfaceLook.PANEL,
      'data-tone': props.tone ?? undefined,
    },
    props.children,
  );
}

type SurfaceProps = {
  children: ReactNode;
  element?: SurfaceElement | undefined;
  label?: string | undefined;
  labelledBy?: string | undefined;
  look?: SurfaceLook | undefined;
  tone?: Tone | null | undefined;
};
