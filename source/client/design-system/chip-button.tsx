import type { ReactNode } from 'react';
import '#source/client/design-system/button.css';
import '#source/client/design-system/count-badge.css';

export function ChipButton(props: ChipButtonProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      className="filter-button"
      data-state={props.isActive ? 'active' : undefined}
      onClick={() => {
        props.onClick();
      }}
      type="button"
    >
      {props.children}
      {props.badge == null ? null : (
        <span aria-hidden="true" className="count-badge">
          {props.badge}
        </span>
      )}
    </button>
  );
}

type ChipButtonProps = {
  badge?: string | null | undefined;
  children: ReactNode;
  isActive: boolean;
  isExpanded: boolean;
  label?: string | undefined;
  onClick: () => void;
};
