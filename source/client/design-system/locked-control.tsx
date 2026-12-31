import type { ReactElement, ReactNode } from 'react';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/field.css';

export function LockedControl(props: LockedControlProps): ReactNode {
  if (props.disabledReason == null) {
    return props.children;
  }
  return (
    <>
      <Tooltip label={props.disabledReason}>
        <div className="disabled-control" data-part="disabled-control">
          {props.children}
        </div>
      </Tooltip>
      <input name={props.name} type="hidden" value={props.value} />
    </>
  );
}

type LockedControlProps = {
  children: ReactElement;
  disabledReason: string | null;
  name: string | undefined;
  value: string;
};
