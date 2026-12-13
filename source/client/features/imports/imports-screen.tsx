import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { GroupLotsView } from '#source/contract/api';
import { loadGroupLots } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { Dialog } from '#source/client/design-system/dialog';
import { PageHeader } from '#source/client/design-system/page-header';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { LoadedScreen } from '#source/client/features/common/loaded';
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
import { caixaHeadings } from '#source/client/texts/content';
import { expectedFormatText, listDownloadPendingText } from '#source/client/texts/sentences';
import { ActivityKind } from '#source/contract/shared';

export function ImportScreen(): ReactNode {
  const params = useParams();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(
    async () => loadGroupLots(groupId, new URLSearchParams()),
    `imports-${groupId}`,
  );
  const handleChanged = loaded.reload;
  usePageTitle(copy.import.title);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <ImportContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </LoadedScreen>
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
            onFormat={() => {
              setIsFormatShown(true);
            }}
            onSend={() => {
              setIsSending(true);
            }}
          />
        }
        subtitle={copy.import.help}
        title={copy.import.title}
      />
      <Panel look={PanelLook.PLAIN} title={copy.import.listDownload}>
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {check == null
            ? listDownloadPendingText(props.view.group.savedSearch.states)
            : `${formatShortMoment(check.activity.createdAt)} · ${textIn(check, 'state')} · ${
                countIn(check, 'isAvailable') === 1
                  ? copy.import.listAvailable
                  : copy.import.listRefused
              }`}
        </Paragraph>
      </Panel>
      <Panel look={PanelLook.PLAIN} title={copy.import.lastRun}>
        {latest == null ? (
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {copy.common.emptyActivity}
          </Paragraph>
        ) : (
          <>
            <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
              {formatShortMoment(latest.activity.createdAt)} · {textIn(latest, 'origin')}
            </Paragraph>
            <RunCounters entry={latest} />
          </>
        )}
      </Panel>
      {runs.length > 0 ? (
        <Panel look={PanelLook.PLAIN} title={copy.import.runHistory}>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {copy.import.runFileNote}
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
        title={copy.import.sendCsv}
      >
        <UploadForm
          groupId={props.groupId}
          onCancel={() => {
            setIsSending(false);
          }}
          onDone={props.onChanged}
        />
      </Dialog>
      <Dialog
        isOpen={isFormatShown}
        onOpenChange={setIsFormatShown}
        route="list-format"
        title={copy.import.expectedFormat}
      >
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {expectedFormatText(caixaHeadings.length)}
        </Paragraph>
        <FormatList />
      </Dialog>
    </>
  );
}

type ImportContentProps = { groupId: string; onChanged: () => void; view: GroupLotsView };
