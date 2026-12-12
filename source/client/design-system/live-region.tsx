import type { ReactNode } from 'react';
import { Emphasis } from '#source/client/design-system/tone';
import { LiveMode, Paragraph, TextSize } from '#source/client/design-system/typography';

export function LiveRegion(props: LiveRegionProps): ReactNode {
  return (
    <Paragraph
      isReaderOnly={props.isVisible !== true}
      live={LiveMode.POLITE}
      size={TextSize.TINY}
      tone={Emphasis.SOFT}
    >
      {props.children}
    </Paragraph>
  );
}

type LiveRegionProps = { children: ReactNode; isVisible?: boolean | undefined };
