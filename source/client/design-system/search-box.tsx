import type { ReactNode } from 'react';
import { useState } from 'react';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { Tooltip } from '#source/client/design-system/tooltip.tsx';

export function SearchBox(props: SearchBoxProps): ReactNode {
  const [text, setText] = useState(props.defaultValue);
  return (
    <search className="search-field">
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          props.onSearch(text.trim());
        }}
      >
        <input
          aria-label={props.label}
          name={props.name}
          onChange={(event) => setText(event.currentTarget.value)}
          placeholder={props.label}
          type="search"
          value={text}
        />
        {text.length === 0 ? null : (
          <Tooltip label={props.clearLabel}>
            <button
              aria-label={props.clearLabel}
              className="search-clear"
              onClick={() => {
                setText('');
                props.onSearch('');
              }}
              type="button"
            >
              <Icon kind={IconKind.CLOSE} />
            </button>
          </Tooltip>
        )}
        <Tooltip label={props.submitLabel}>
          <button aria-label={props.submitLabel} className="search-submit" type="submit">
            <Icon kind={IconKind.SEARCH} />
          </button>
        </Tooltip>
      </form>
    </search>
  );
}

type SearchBoxProps = {
  clearLabel: string;
  defaultValue: string;
  label: string;
  name: string;
  onSearch: (text: string) => void;
  submitLabel: string;
};
