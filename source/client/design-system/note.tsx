import type { ReactNode } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';

export function Note(props: NoteProps): ReactNode {
  return (
    <Surface element={SurfaceElement.DIV} look={SurfaceLook.RAIL} tone={props.tone}>
      {props.children}
    </Surface>
  );
}

type NoteProps = { readonly children: ReactNode; readonly tone: NoteTone };

export type NoteTone = Tone.DANGER | Tone.NEUTRAL | Tone.SUCCESS | Tone.WARNING;
