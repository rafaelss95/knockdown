import type { ReactNode } from 'react';
import { createElement } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import '#source/client/design-system/surface.css';

export enum SurfaceElement {
  ARTICLE = 'article',
  DIV = 'div',
  HEADER = 'header',
  SECTION = 'section',
  SPAN = 'span',
}

export enum SurfaceLook {
  CARD = 'card',
  DOCUMENT = 'document',
  DOCUMENT_HEAD = 'document-head',
  DOCUMENT_META = 'document-meta',
  FLOATING = 'floating',
  FRAMED = 'framed',
  NOTICE = 'notice',
  OUTLINE = 'outline',
  PANEL = 'panel',
  RAIL = 'rail',
  READING = 'reading',
  TILE = 'tile',
}

export function SurfaceMedia(props: SurfaceMediaProps): ReactNode {
  return <div className="surface-media">{props.children}</div>;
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

type SurfaceMediaProps = { readonly children: ReactNode };

type SurfaceProps = {
  readonly children: ReactNode;
  readonly element?: SurfaceElement | undefined;
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly look?: SurfaceLook | undefined;
  readonly tone?: Tone | null | undefined;
};
