import type { ReactNode } from 'react';
import { List, ListItem, ListMarker } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';

export function HowPanel(props: HowPanelProps): ReactNode {
  return (
    <Panel look={PanelStyle.PLAIN} title={props.title}>
      <List marker={ListMarker.BULLET}>
        {props.points.map((point) => (
          <ListItem key={point}>
            <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
              {point}
            </Text>
          </ListItem>
        ))}
      </List>
    </Panel>
  );
}

type HowPanelProps = {
  points: readonly string[];
  title: string;
};
