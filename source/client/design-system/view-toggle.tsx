import type { ReactNode } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { Group, GroupLook } from '#source/client/design-system/form';
import { GridIcon, ListIcon } from '#source/client/design-system/icon';
import { ToggleButton, ToggleLook } from '#source/client/design-system/toggle-button';
import { ListView } from '#source/client/design-system/view-preference';

export function ViewToggle(props: ViewToggleProps): ReactNode {
  return (
    <Group label={designText().viewLabel} look={GroupLook.VIEWS}>
      <ToggleButton
        isPressed={props.view === ListView.TABLE}
        look={ToggleLook.VIEW}
        onClick={() => {
          props.onChoose(ListView.TABLE);
        }}
      >
        <ListIcon />
        {designText().viewTable}
      </ToggleButton>
      <ToggleButton
        isPressed={props.view === ListView.CARDS}
        look={ToggleLook.VIEW}
        onClick={() => {
          props.onChoose(ListView.CARDS);
        }}
      >
        <GridIcon />
        {designText().viewCards}
      </ToggleButton>
    </Group>
  );
}

type ViewToggleProps = { onChoose: (view: ListView) => void; view: ListView };
