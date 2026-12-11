import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { GroupLotsView } from '#source/contract/api';
import { loadGroupLots } from '#source/client/api/groups';
import { copy, listDownloadPendingText } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { Dialog } from '#source/client/design-system/dialog';
import { PageHeader } from '#source/client/design-system/page-header';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { Loaded } from '#source/client/features/common/loaded';
import {
  countIn,
  FormatList,
  ManualImportMenu,
  RunCounters,
  runColumns,
  textIn,
} from '#source/client/features/imports/import-runs';
import { UploadForm } from '#source/client/features/imports/import-upload';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { ActivityKind } from '#source/contract/shared';

export function ImportScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(
    async () => loadGroupLots(groupId, new URLSearchParams()),
    `imports-${groupId}`,
  );
  const handleChanged = loaded.reload;
  usePageTitle(copy.imports);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />}
      loaded={loaded}
    >
      {(view) => <ImportContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </Loaded>
  );
}

function ImportContent(props: ImportContentProps): ReactNode {
  const [isSending, setIsSending] = useState(false);
  const [isFormatShown, setIsFormatShown] = useState(false);
  const runs = props.view.feed.filter(
    (entry) => entry.activity.kind === ActivityKind.LIST_IMPORTED,
  );
  const check =
    props.view.feed.find((entry) => entry.activity.kind === ActivityKind.LIST_CHECKED) ?? null;
  const [latest] = runs;
  return (
    <>
      <PageHeader
        actions={
          <ManualImportMenu
            onFormat={() => setIsFormatShown(true)}
            onSend={() => setIsSending(true)}
          />
        }
        subtitle={copy.importHelp}
        title={copy.imports}
      />
      <Panel look={PanelStyle.PLAIN} title={copy.listDownload}>
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {check == null
            ? listDownloadPendingText(props.view.group.savedSearch.states)
            : `${formatShortMoment(check.activity.createdAt)} · ${textIn(check, 'state')} · ${
                countIn(check, 'isAvailable') === 1 ? copy.listAvailable : copy.listRefused
              }`}
        </Paragraph>
      </Panel>
      <Panel look={PanelStyle.PLAIN} title={copy.lastRun}>
        {latest == null ? (
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.emptyActivity}
          </Paragraph>
        ) : (
          <>
            <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
              {formatShortMoment(latest.activity.createdAt)} · {textIn(latest, 'origin')}
            </Paragraph>
            <RunCounters entry={latest} />
          </>
        )}
      </Panel>
      {runs.length > 0 ? (
        <Panel look={PanelStyle.PLAIN} title={copy.runHistory}>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.runFileNote}
          </Paragraph>
          <DataView
            columns={runColumns(props.groupId, props.view.importFileIds)}
            name="imports"
            rowKey={(entry) => contentKey(entry.activity)}
            rows={runs}
          />
        </Panel>
      ) : null}
      <Dialog
        isCloseShown={false}
        isOpen={isSending}
        onOpenChange={setIsSending}
        route="send-list"
        title={copy.sendCsv}
      >
        <UploadForm
          groupId={props.groupId}
          onCancel={() => setIsSending(false)}
          onDone={props.onChanged}
        />
      </Dialog>
      <Dialog
        isOpen={isFormatShown}
        onOpenChange={setIsFormatShown}
        route="list-format"
        title={copy.expectedFormat}
      >
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {copy.expectedFormatNote}
        </Paragraph>
        <FormatList />
      </Dialog>
    </>
  );
}

type ImportContentProps = {
  groupId: string;
  onChanged: () => void;
  view: GroupLotsView;
};
