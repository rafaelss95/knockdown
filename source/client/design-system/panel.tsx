import type { ReactNode } from 'react';
import { useId } from 'react';
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';

export enum PanelStyle {
  FRAMED = 'framed',
  PLAIN = 'plain',
}

export function Panel(props: PanelProps): ReactNode {
  const generatedId = useId();
  const titleId = props.anchorId ?? generatedId;
  const isFramed = props.look === PanelStyle.FRAMED;
  return (
    <section
      aria-labelledby={titleId}
      className="panel"
      data-style={isFramed ? 'framed' : undefined}
    >
      <div className="panel-head">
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
      </div>
      {props.children}
    </section>
  );
}

type PanelProps = {
  action?: ReactNode;
  anchorId?: string | undefined;
  children: ReactNode;
  look: PanelStyle;
  note?: ReactNode;
  title: string;
};
