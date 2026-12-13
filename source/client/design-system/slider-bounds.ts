export function sliderMaximum(bounds: SliderBounds): number {
  return Math.max(bounds.maximum, bounds.minimum + bounds.step);
}

type SliderBounds = { maximum: number; minimum: number; step: number };
