import type { ReactNode } from 'react';
import { useState } from 'react';
import { CloseIcon, SearchIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/search-box.css';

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
          className="search-input"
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
              <CloseIcon />
            </button>
          </Tooltip>
        )}
        <Tooltip label={props.submitLabel}>
          <button aria-label={props.submitLabel} className="search-submit" type="submit">
            <SearchIcon />
          </button>
        </Tooltip>
      </form>
    </search>
  );
}

type SearchBoxProps = {
  readonly clearLabel: string;
  readonly defaultValue: string;
  readonly label: string;
  readonly name: string;
  readonly onSearch: (text: string) => void;
  readonly submitLabel: string;
};
