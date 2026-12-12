import type { ReactNode } from 'react';
import { useId } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Surface, SurfaceLook, SurfaceMedia } from '#source/client/design-system/surface';
import { Emphasis } from '#source/client/design-system/tone';
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';

export enum PanelLook {
  FRAMED = 'framed',
  PLAIN = 'plain',
}

export function Panel(props: PanelProps): ReactNode {
  const generatedId = useId();
  const titleId = props.anchorId ?? generatedId;
  const isFramed = props.look === PanelLook.FRAMED;
  return (
    <Surface labelledBy={titleId} look={isFramed ? SurfaceLook.FRAMED : SurfaceLook.PANEL}>
      {props.media == null ? null : <SurfaceMedia>{props.media}</SurfaceMedia>}
      {props.isTitleHidden === true ? (
        <Heading id={titleId} isReaderOnly level={HeadingLevel.TWO}>
          {props.title}
        </Heading>
      ) : (
        <Stack
          align={Alignment.CENTER}
          direction={Direction.ROW}
          gap={Space.LARGE}
          justify={Justification.BETWEEN}
        >
          <Heading
            id={titleId}
            isLabel={!isFramed}
            level={HeadingLevel.TWO}
            size={isFramed ? TextSize.MEDIUM : TextSize.CAPTION}
            tone={isFramed ? Emphasis.DEFAULT : Emphasis.FAINT}
            weight={isFramed ? TextWeight.SEMIBOLD : TextWeight.REGULAR}
          >
            {props.title}
          </Heading>
          {props.note != null ? (
            <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
              {props.note}
            </Text>
          ) : null}
          {props.action}
        </Stack>
      )}
      {props.children}
    </Surface>
  );
}

type PanelProps = {
  action?: ReactNode;
  anchorId?: string | undefined;
  children: ReactNode;
  isTitleHidden?: boolean | undefined;
  look: PanelLook;
  media?: ReactNode;
  note?: ReactNode;
  title: string;
};
