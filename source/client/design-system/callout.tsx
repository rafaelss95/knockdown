import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { AlertRegion } from '#source/client/design-system/alert-region.tsx';
import { Box, BoxLook, BoxTone } from '#source/client/design-system/box.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';
import { Space, Stack } from '#source/client/design-system/layout.tsx';
import { Paragraph, Text, TextWeight } from '#source/client/design-system/typography.tsx';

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
  const box = (
    <Box
      look={BoxLook.CALLOUT}
      tone={props.tone === CalloutTone.DANGER ? BoxTone.DANGER : BoxTone.WARNING}
    >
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
    </Box>
  );
  return props.isAlert === true ? <AlertRegion>{box}</AlertRegion> : box;
}

type CalloutProps = {
  action?: ReactNode;
  children: ReactNode;
  icon?: IconKind | undefined;
  isAlert?: boolean | undefined;
  title?: string | undefined;
  tone: CalloutTone;
};
