import type { ReactNode } from 'react';
import { List, ListMarker } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

export function HowPanel(props: HowPanelProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={props.title}>
      <List.Root marker={ListMarker.BULLET}>
        {props.points.map((point) => (
          <List.Item key={point}>
            <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
              {point}
            </Text>
          </List.Item>
        ))}
      </List.Root>
    </Panel>
  );
}

type HowPanelProps = { points: ReadonlyArray<string>; title: string };
