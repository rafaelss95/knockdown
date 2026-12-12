import type { ReactNode } from 'react';
import { useId } from 'react';
import { Surface, SurfaceLook } from '#source/client/design-system/surface';
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/panel.css';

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
      {props.isTitleHidden === true ? (
        <Heading id={titleId} isReaderOnly level={HeadingLevel.TWO}>
          {props.title}
        </Heading>
      ) : (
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
  look: PanelStyle;
  note?: ReactNode;
  title: string;
};
