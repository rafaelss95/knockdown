import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { ListView } from '#source/client/design-system/view-preference.ts';

export function ViewToggle(props: ViewToggleProps): ReactNode {
  return (
    <fieldset aria-label={copy.viewLabel} className="view-toggle">
      <button
        aria-pressed={props.view === ListView.TABLE ? 'true' : 'false'}
        className="view-option"
        onClick={() => props.onChoose(ListView.TABLE)}
        type="button"
      >
        <Icon kind={IconKind.LIST} />
        {copy.viewTable}
      </button>
      <button
        aria-pressed={props.view === ListView.CARDS ? 'true' : 'false'}
        className="view-option"
        onClick={() => props.onChoose(ListView.CARDS)}
        type="button"
      >
        <Icon kind={IconKind.GRID} />
        {copy.viewCards}
      </button>
    </fieldset>
  );
}

type ViewToggleProps = {
  onChoose: (view: ListView) => void;
  view: ListView;
};
