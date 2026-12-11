import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Box, BoxElement, BoxLook, BoxTone } from '#source/client/design-system/box.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';

export enum EmptyTone {
  ERROR = 'error',
  QUIET = 'quiet',
}

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <Box element={BoxElement.SECTION} look={BoxLook.EMPTY} tone={boxToneOf(props.tone)}>
      <Icon kind={props.icon} />
      <Heading level={HeadingLevel.TWO} size={TextSize.TITLE} weight={TextWeight.BOLD}>
        {props.title}
      </Heading>
      {props.text ? (
        <Paragraph size={TextSize.MEDIUM} tone={TextTone.SOFT}>
          {props.text}
        </Paragraph>
      ) : null}
      {props.children ? <Box look={BoxLook.EMPTY_ACTIONS}>{props.children}</Box> : null}
    </Box>
  );
}

function boxToneOf(tone: EmptyTone | undefined): BoxTone | null {
  switch (tone) {
    case EmptyTone.ERROR:
      return BoxTone.DANGER;
    case EmptyTone.QUIET:
      return BoxTone.NEUTRAL;
    case undefined:
      return null;
  }
}

type EmptyStateProps = {
  children?: ReactNode;
  icon: IconKind;
  text?: string;
  title: string;
  tone: EmptyTone;
};
