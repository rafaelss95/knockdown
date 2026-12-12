import type { ReactNode } from 'react';
import { useId } from 'react';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';
import '#source/client/design-system/progress-bar.css';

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
  readonly label: string;
  readonly maximum: number;
  readonly value: number;
};
