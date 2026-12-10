import type { JSX } from '@solidjs/web';
import { copy } from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { ListView } from '#source/client/view-preference.ts';

export function ViewToggle(props: ViewToggleProps): JSX.Element {
  return (
    <div aria-label={copy.viewLabel} class="view-toggle" role="group">
      <button
        aria-pressed={props.view === ListView.TABLE ? 'true' : 'false'}
        class="view-option"
        onClick={() => props.onChoose(ListView.TABLE)}
        type="button"
      >
        <Icon kind={IconKind.LIST} />
        {copy.viewTable}
      </button>
      <button
        aria-pressed={props.view === ListView.CARDS ? 'true' : 'false'}
        class="view-option"
        onClick={() => props.onChoose(ListView.CARDS)}
        type="button"
      >
        <Icon kind={IconKind.GRID} />
        {copy.viewCards}
      </button>
    </div>
  );
}

type ViewToggleProps = {
  onChoose: (view: ListView) => void;
  view: ListView;
};
