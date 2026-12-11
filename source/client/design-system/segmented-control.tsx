import type { ReactNode } from 'react';

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className="theme-choice">
      <span className="menu-label">{props.label}</span>
      <div className="segmented">
        {props.options.map((option) => (
          <button
            aria-pressed={props.value === option.value}
            className="segment"
            key={option.value}
            onClick={() => props.onChange(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type SegmentedControlProps<T extends string> = {
  label: string;
  onChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
  value: T;
};

type SegmentOption<T extends string> = {
  label: string;
  value: T;
};
