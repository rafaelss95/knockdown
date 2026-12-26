import type { ReactNode } from 'react';
import '#source/client/design-system/cell-meter.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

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
      <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
        {props.label}
      </Text>
    </span>
  );
}

type CellMeterProps = { cells: ReadonlyArray<string>; filledCount: number; label: string };
