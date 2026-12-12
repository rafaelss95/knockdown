import type { ReactNode } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';

export function Tile(props: TileProps): ReactNode {
  return (
    <Surface element={SurfaceElement.SPAN} look={SurfaceLook.TILE} tone={props.tone}>
      {props.children}
    </Surface>
  );
}

type TileProps = { readonly children: ReactNode; readonly tone?: Tone.ACTION | undefined };
