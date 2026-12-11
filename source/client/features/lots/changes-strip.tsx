import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FeedEntry } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { changesAlertText, copy, importedAtText } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Count } from '#source/client/design-system/count.tsx';
import { Sheet } from '#source/client/design-system/dialog.tsx';
import { Dot, DotTone } from '#source/client/design-system/dot.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import {
  Alignment,
  Direction,
  Space,
  Stack,
  StackElement,
} from '#source/client/design-system/layout.tsx';
import { Strip } from '#source/client/design-system/strip.tsx';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { ActivityFeed } from '#source/client/features/lots/activity-feed.tsx';
import { formatShortMoment } from '#source/client/format.ts';
import { ActivityKind } from '#source/contract/shared.ts';

export function ChangesStrip(props: ChangesStripProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const latest =
    props.feed.find((entry) => entry.activity.kind === ActivityKind.LIST_IMPORTED) ?? null;
  const count = (key: string): string => String(latest?.activity.detail[key] ?? 0);
  const alert =
    props.feed.find(
      (entry) => entry.activity.kind === ActivityKind.LOT_CHANGED && entry.opportunity != null,
    ) ?? null;
  const alertLot = alert?.opportunity ?? null;
  return (
    <Stack element={StackElement.SECTION} label={copy.activityTitle}>
      <Strip>
        {alertLot == null && latest == null ? null : (
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
            <Dot tone={DotTone.SUCCESS} />
            {alert == null || alertLot == null ? null : (
              <Text size={TextSize.CAPTION} tone={TextTone.SOFT}>
                {changesAlertText(activityDetail(alert.activity), alertLot.lot.sourceIdentifier)}
              </Text>
            )}
            {latest == null ? null : (
              <>
                <Text size={TextSize.CAPTION} tone={TextTone.SOFT}>
                  {importedAtText(formatShortMoment(latest.activity.createdAt))}
                </Text>
                <Count label={copy.changesNew} value={count('created')} />
                <Count label={copy.changesChanged} value={count('changed')} />
                <Count label={copy.changesDelisted} value={count('delisted')} />
                <Count isAlarming label={copy.changesRejected} value={count('rejected')} />
              </>
            )}
          </Stack>
        )}
        <Button
          isExpanded={isOpen}
          onClick={() => setIsOpen(true)}
          size={ButtonSize.SMALL}
          tone={ButtonTone.TEXT}
          trailingIcon={IconKind.ARROW_RIGHT}
        >
          {copy.activityTitle}
        </Button>
      </Strip>
      <Sheet isOpen={isOpen} onOpenChange={setIsOpen} title={copy.activityTitle}>
        <ActivityFeed feed={props.feed} onChanged={props.onChanged} />
      </Sheet>
    </Stack>
  );
}

type ChangesStripProps = {
  feed: readonly FeedEntry[];
  onChanged: () => void;
};
