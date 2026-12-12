import type { ReactNode } from 'react';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';
import '#source/client/design-system/cell-meter.css';

export function CellMeter(props: CellMeterProps): ReactNode {
  return (
    <span className="cell-meter">
      <span aria-hidden="true" className="cell-meter-cells">
        {props.cells.map((cell, position) => (
          <span
            className="cell-meter-cell"
            data-filled={position < props.filledCount ? 'true' : undefined}
            key={cell}
          />
        ))}
      </span>
      <Text size={TextSize.TINY} tone={TextTone.SOFT}>
        {props.label}
      </Text>
    </span>
  );
}

type CellMeterProps = {
  readonly cells: readonly string[];
  readonly filledCount: number;
  readonly label: string;
};
