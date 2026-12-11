import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon';
import { AlertRegion } from '#source/client/design-system/alert-region';
import { Icon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import {
  Surface,
  SurfaceElement,
  SurfaceLook,
  SurfaceTone,
} from '#source/client/design-system/surface';
import { Paragraph, Text, TextWeight } from '#source/client/design-system/typography';

export enum CalloutTone {
  DANGER = 'danger',
  WARNING = 'warning',
}

export function Callout(props: CalloutProps): ReactNode {
  const title =
    props.title == null ? null : (
      <>
        <Text weight={TextWeight.SEMIBOLD}>{props.title}</Text>{' '}
      </>
    );
  const notice = (
    <Surface
      element={SurfaceElement.DIV}
      look={SurfaceLook.NOTICE}
      tone={props.tone === CalloutTone.DANGER ? SurfaceTone.DANGER : SurfaceTone.WARNING}
    >
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        {props.icon == null ? null : <Icon kind={props.icon} />}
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
  return props.isAlert === true ? <AlertRegion>{notice}</AlertRegion> : notice;
}

type CalloutProps = {
  action?: ReactNode;
  children: ReactNode;
  icon?: IconKind | undefined;
  isAlert?: boolean | undefined;
  title?: string | undefined;
  tone: CalloutTone;
};
