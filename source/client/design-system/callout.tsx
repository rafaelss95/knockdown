import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import type { Tone } from '#source/client/design-system/tone';
import { Announcement } from '#source/client/design-system/announcement';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import { Paragraph, Text, TextWeight } from '#source/client/design-system/typography';

export function Callout(props: CalloutProps): ReactNode {
  const title =
    props.title == null ? null : (
      <>
        <Text weight={TextWeight.SEMIBOLD}>{props.title}</Text>{' '}
      </>
    );
  const notice = (
    <Surface element={SurfaceElement.DIV} look={SurfaceLook.NOTICE} tone={props.tone}>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        {props.icon == null ? null : <props.icon />}
        <Stack gap={Space.XSMALL} isGrowing>
          {typeof props.children === 'string' ? (
            <Paragraph>
              {title}
              {props.children}
            </Paragraph>
          ) : (
            <>
              {title}
              {props.children}
            </>
          )}
        </Stack>
        {props.action}
      </Stack>
    </Surface>
  );
  return props.isAnnounced === true ? <Announcement>{notice}</Announcement> : notice;
}

type CalloutProps = {
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly icon?: IconComponent | undefined;
  readonly isAnnounced?: boolean | undefined;
  readonly title?: string | undefined;
  readonly tone: Tone.DANGER | Tone.WARNING;
};
