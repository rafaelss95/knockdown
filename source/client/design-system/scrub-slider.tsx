import type { ReactNode } from 'react';
import { Slider } from '@base-ui/react/slider';
import { sliderMaximum } from '#source/client/design-system/slider-bounds';
import '#source/client/design-system/scrub-slider.css';
import '#source/client/design-system/slider.css';

export function ScrubSlider(props: ScrubSliderProps): ReactNode {
  return (
    <Slider.Root
      className="scrub-slider slider"
      largeStep={props.largeStep}
      max={sliderMaximum(props)}
      min={props.minimum}
      onValueChange={(value) => {
        if (typeof value === 'number') {
          props.onChange(value);
        }
      }}
      step={props.step}
      value={props.value}
    >
      <Slider.Control className="slider-control">
        <Slider.Track className="slider-track">
          <Slider.Indicator className="slider-indicator" />
          <Slider.Thumb aria-label={props.label} className="scrub-slider-thumb slider-thumb" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

type ScrubSliderProps = {
  label: string;
  largeStep: number;
  maximum: number;
  minimum: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
};
