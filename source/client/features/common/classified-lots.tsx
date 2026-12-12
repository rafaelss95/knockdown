import type { ReactNode } from 'react';
import type { PipelineColumn } from '#source/domain/pipeline';
import { destinationText, moreLotsText } from '#source/client/copy';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListMarker } from '#source/client/design-system/list';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';

const SHOWN_LOT_COUNT = 3;

export function ClassifiedLots(props: ClassifiedLotsProps): ReactNode {
  return (
    <Stack gap={Space.SMALL}>
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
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
    <List gap={Space.XSMALL} marker={ListMarker.BULLET}>
      {shown.map((lot) => (
        <ListItem key={lot.id}>{lot.title}</ListItem>
      ))}
      {hiddenCount > 0 ? <ListItem>{moreLotsText(hiddenCount)}</ListItem> : null}
    </List>
  );
}

type ClassifiedLotsProps = { readonly column: PipelineColumn; readonly lots: readonly NamedLot[] };

type LotNamesProps = { readonly lots: readonly NamedLot[] };

export type NamedLot = { readonly id: string; readonly title: string };
