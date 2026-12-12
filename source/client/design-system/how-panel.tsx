import type { ReactNode } from 'react';
import { List, ListItem, ListMarker } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

export function HowPanel(props: HowPanelProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={props.title}>
      <List marker={ListMarker.BULLET}>
        {props.points.map((point) => (
          <ListItem key={point}>
            <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
              {point}
            </Text>
          </ListItem>
        ))}
      </List>
    </Panel>
  );
}

type HowPanelProps = { points: readonly string[]; title: string };
