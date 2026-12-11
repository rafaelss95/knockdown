import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FeedEntry } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { changesAlertText, copy, importedAtText } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Sheet } from '#source/client/design-system/dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { ActivityFeed } from '#source/client/features/lots/activity-feed.tsx';
import { formatShortMoment } from '#source/client/format.ts';
import { ActivityKind } from '#source/contract/shared.ts';

export function ChangesStrip(props: ChangesStripProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const latestImport = (): FeedEntry | null =>
    props.feed.find((entry) => entry.activity.kind === ActivityKind.LIST_IMPORTED) ?? null;
  const count = (key: string): string => String(latestImport()?.activity.detail[key] ?? 0);
  const alert =
    props.feed.find(
      (entry) => entry.activity.kind === ActivityKind.LOT_CHANGED && entry.opportunity != null,
    ) ?? null;
  return (
    <section aria-label={copy.activityTitle} className="changes">
      <div className="changes-strip">
        <div className="changes-summary">
          <span aria-hidden="true" className="changes-dot" />
          {alert?.opportunity == null ? null : (
            <span className="changes-alert">
              {changesAlertText(
                activityDetail(alert.activity),
                alert.opportunity.lot.sourceIdentifier,
              )}
            </span>
          )}
          {((entry) =>
            entry ? (
              <>
                <span className="changes-time">
                  {importedAtText(formatShortMoment(entry.activity.createdAt))}
                </span>
                <span className="changes-count">
                  <strong>{count('created')}</strong> {copy.changesNew}
                </span>
                <span className="changes-count">
                  <strong>{count('changed')}</strong> {copy.changesChanged}
                </span>
                <span className="changes-count">
                  <strong>{count('delisted')}</strong> {copy.changesDelisted}
                </span>
                <span className="changes-count" data-tone="loss">
                  <strong>{count('rejected')}</strong> {copy.changesRejected}
                </span>
              </>
            ) : null)(latestImport())}
        </div>
        <Button
          isExpanded={isOpen}
          onClick={() => setIsOpen(true)}
          size={ButtonSize.SMALL}
          tone={ButtonTone.TEXT}
          trailingIcon={IconKind.ARROW_RIGHT}
        >
          {copy.activityTitle}
        </Button>
      </div>
      <Sheet isOpen={isOpen} onOpenChange={setIsOpen} title={copy.activityTitle}>
        <ActivityFeed feed={props.feed} onChanged={props.onChanged} />
      </Sheet>
    </section>
  );
}

type ChangesStripProps = {
  feed: readonly FeedEntry[];
  onChanged: () => void;
};
