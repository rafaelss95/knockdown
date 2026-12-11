import type { ReactNode } from 'react';
import { useId } from 'react';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';

export function ProgressBar(props: ProgressBarProps): ReactNode {
  const id = useId();
  return (
    <div className="field-group">
      <label className="field-legend" htmlFor={id}>
        <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.label}
        </Text>
      </label>
      <progress className="progress" id={id} max={props.maximum} value={props.value} />
    </div>
  );
}

type ProgressBarProps = {
  label: string;
  maximum: number;
  value: number;
};
