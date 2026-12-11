import type { ReactNode } from 'react';
import {
  LiveMode,
  Paragraph,
  TextSize,
  TextTone,
} from '#source/client/design-system/typography.tsx';

export function LiveRegion(props: LiveRegionProps): ReactNode {
  return (
    <Paragraph
      isReaderOnly={props.isVisible !== true}
      live={LiveMode.POLITE}
      size={TextSize.TINY}
      tone={TextTone.SOFT}
    >
      {props.children}
    </Paragraph>
  );
}

type LiveRegionProps = {
  children: ReactNode;
  isVisible?: boolean | undefined;
};
