import type { ReactNode } from 'react';
import { Slider } from '@base-ui/react/slider';
import { useId, useState } from 'react';
import '#source/client/design-system/field.css';
import '#source/client/design-system/slider.css';

export function SliderField(props: SliderFieldProps): ReactNode {
  const [value, setValue] = useState(props.defaultValue);
  const labelId = useId();
  return (
    <div className="field-group">
      <p className="field-label" id={labelId}>
        {props.label}
      </p>
      <output className="field-value">{props.format(value)}</output>
      <Slider.Root
        aria-labelledby={labelId}
        className="slider"
        max={props.maximum}
        min={props.minimum}
        onValueChange={(next) => {
          if (typeof next === 'number') {
            setValue(next);
          }
        }}
        step={props.step}
        value={value}
      >
        <Slider.Control className="slider-control">
          <Slider.Track className="slider-track">
            <Slider.Indicator className="slider-indicator" />
            <Slider.Thumb aria-label={props.label} className="slider-thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <input
        name={props.name}
        type="hidden"
        value={value === props.minimum ? '' : String(Math.round(value / props.unit))}
      />
    </div>
  );
}

type SliderFieldProps = {
  readonly defaultValue: number;
  readonly format: (value: number) => string;
  readonly label: string;
  readonly maximum: number;
  readonly minimum: number;
  readonly name: string;
  readonly step: number;
  readonly unit: number;
};
