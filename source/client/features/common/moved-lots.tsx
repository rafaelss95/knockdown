import type { ReactNode } from 'react';
import type { FunnelColumn } from '#source/domain/funnel';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListMarker } from '#source/client/design-system/list';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { destinationText, moreLotsText } from '#source/client/texts/selection-texts';

const SHOWN_LOT_COUNT = 3;

export function MovedLots(props: MovedLotsProps): ReactNode {
  return (
    <Stack gap={Space.SMALL}>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {destinationText(props.column, props.lots.length)}
      </Paragraph>
      <LotNames lots={props.lots} />
    </Stack>
  );
}

export function LotNames(props: LotNamesProps): ReactNode {
  const shown = props.lots.slice(0, SHOWN_LOT_COUNT);
  const hiddenCount = props.lots.length - shown.length;
  return (
    <List.Root gap={Space.XSMALL} marker={ListMarker.BULLET}>
      {shown.map((lot) => (
        <List.Item key={lot.id}>{lot.title}</List.Item>
      ))}
      {hiddenCount > 0 ? <List.Item>{moreLotsText(hiddenCount)}</List.Item> : null}
    </List.Root>
  );
}

type LotNamesProps = { lots: ReadonlyArray<NamedLot> };

type MovedLotsProps = { column: FunnelColumn; lots: ReadonlyArray<NamedLot> };

export type NamedLot = { id: string; title: string };
