import type { ReactNode } from 'react';
import { useId } from 'react';
import '#source/client/design-system/progress-bar.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

export function ProgressBar(props: ProgressBarProps): ReactNode {
  const id = useId();
  return (
    <div className="field-group">
      <label className="field-legend" htmlFor={id}>
        <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
          {props.label}
        </Text>
      </label>
      <progress className="progress" id={id} max={props.maximum} value={props.value} />
    </div>
  );
}

type ProgressBarProps = { label: string; maximum: number; value: number };
