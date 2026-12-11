import type { ReactNode } from 'react';
import { designText } from '#source/client/design-system/design-text.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { ListView } from '#source/client/design-system/view-preference.ts';

export function ViewToggle(props: ViewToggleProps): ReactNode {
  return (
    <fieldset aria-label={designText().viewLabel} className="view-toggle">
      <button
        aria-pressed={props.view === ListView.TABLE ? 'true' : 'false'}
        className="view-option"
        onClick={() => props.onChoose(ListView.TABLE)}
        type="button"
      >
        <Icon kind={IconKind.LIST} />
        {designText().viewTable}
      </button>
      <button
        aria-pressed={props.view === ListView.CARDS ? 'true' : 'false'}
        className="view-option"
        onClick={() => props.onChoose(ListView.CARDS)}
        type="button"
      >
        <Icon kind={IconKind.GRID} />
        {designText().viewCards}
      </button>
    </fieldset>
  );
}

type ViewToggleProps = {
  onChoose: (view: ListView) => void;
  view: ListView;
};
