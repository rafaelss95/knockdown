import type { ReactNode } from 'react';
import { List, ListItem, ListMarker } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';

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

type HowPanelProps = { readonly points: readonly string[]; readonly title: string };
