import type { ReactNode } from 'react';
import { Slider } from '@base-ui/react/slider';
import { useId, useState } from 'react';
import { designText } from '#source/client/design-system/design-text';
import '#source/client/design-system/field.css';
import '#source/client/design-system/slider.css';

export function RangeSliderField(props: RangeSliderFieldProps): ReactNode {
  const [values, setValues] = useState<readonly number[]>([props.low, props.high]);
  const [low = props.minimum, high = props.maximum] = values;
  const labelId = useId();
  return (
    <div className="field-group">
      <p className="field-label" id={labelId}>
        {props.label}
      </p>
      <output className="field-value">
        {designText().rangeText(props.format(low), props.format(high))}
      </output>
      <Slider.Root
        aria-labelledby={labelId}
        className="slider"
        max={props.maximum}
        min={props.minimum}
        onValueChange={(next) => {
          if (Array.isArray(next)) {
            setValues(next);
          }
        }}
        step={props.step}
        value={[low, high]}
      >
        <Slider.Control className="slider-control">
          <Slider.Track className="slider-track">
            <Slider.Indicator className="slider-indicator" />
            <Slider.Thumb aria-label={props.lowLabel} className="slider-thumb" index={0} />
            <Slider.Thumb aria-label={props.highLabel} className="slider-thumb" index={1} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <input
        name={props.lowName}
        type="hidden"
        value={low === props.minimum ? '' : String(Math.round(low / props.unit))}
      />
      <input
        name={props.highName}
        type="hidden"
        value={high === props.maximum ? '' : String(Math.round(high / props.unit))}
      />
    </div>
  );
}

type RangeSliderFieldProps = {
  readonly format: (value: number) => string;
  readonly high: number;
  readonly highLabel: string;
  readonly highName: string;
  readonly label: string;
  readonly low: number;
  readonly lowLabel: string;
  readonly lowName: string;
  readonly maximum: number;
  readonly minimum: number;
  readonly step: number;
  readonly unit: number;
};
