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
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

export enum PanelStyle {
  FRAMED = 'framed',
  PLAIN = 'plain',
}

export function Panel(props: PanelProps): ReactNode {
  const generatedId = useId();
  const titleId = props.anchorId ?? generatedId;
  const isFramed = props.look === PanelStyle.FRAMED;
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
            tone={isFramed ? TextTone.DEFAULT : TextTone.FAINT}
            weight={isFramed ? TextWeight.SEMIBOLD : TextWeight.REGULAR}
          >
            {props.title}
          </Heading>
          {props.note ? (
            <Text size={TextSize.TINY} tone={TextTone.SOFT}>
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
  readonly action?: ReactNode;
  readonly anchorId?: string | undefined;
  readonly children: ReactNode;
  readonly isTitleHidden?: boolean | undefined;
  readonly look: PanelStyle;
  readonly media?: ReactNode;
  readonly note?: ReactNode;
  readonly title: string;
};
