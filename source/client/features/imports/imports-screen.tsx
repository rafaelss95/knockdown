import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { ImportHistoryView } from '#source/contract/api';
import { countOf, textOf } from '#source/client/activity-values';
import { loadImportHistory } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { Dialog } from '#source/client/design-system/dialog';
import { PageHeader } from '#source/client/design-system/page-header';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { LoadedScreen } from '#source/client/features/common/loaded';
import {
  FormatList,
  ManualImportMenu,
  RunCounters,
  runColumns,
} from '#source/client/features/imports/import-runs';
import { UploadForm } from '#source/client/features/imports/import-upload';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { caixaHeadings } from '#source/client/texts/content';
import { expectedFormatText, listDownloadPendingText } from '#source/client/texts/sentences';
import { DialogName } from '#source/contract/app-addresses';

export function ImportScreen(): ReactNode {
  const params = useParams();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(() => loadImportHistory(groupId), groupId);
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
  const { runs } = props.view;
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
      <LastCheckPanel view={props.view} />
      <LastRunPanel latest={latest ?? null} />
      {runs.length > 0 ? <RunHistoryPanel groupId={props.groupId} view={props.view} /> : null}
      <Dialog
        isCloseShown={false}
        isOpen={isSending}
        onOpenChange={setIsSending}
        route={DialogName.SEND_LIST}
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
      <FormatDialog isOpen={isFormatShown} onOpenChange={setIsFormatShown} />
    </>
  );
}

function LastCheckPanel({ view }: LastCheckPanelProps): ReactNode {
  const { lastCheck } = view;
  return (
    <Panel look={PanelLook.PLAIN} title={copy.import.listDownload}>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {lastCheck == null
          ? listDownloadPendingText(view.states)
          : `${formatShortMoment(lastCheck.createdAt)} · ${textOf(lastCheck, 'state')} · ${
              countOf(lastCheck, 'isAvailable') === 1
                ? copy.import.listAvailable
                : copy.import.listRefused
            }`}
      </Paragraph>
    </Panel>
  );
}

function LastRunPanel({ latest }: LastRunPanelProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={copy.import.lastRun}>
      {latest == null ? (
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {copy.common.emptyActivity}
        </Paragraph>
      ) : (
        <>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {formatShortMoment(latest.createdAt)} · {textOf(latest, 'origin')}
          </Paragraph>
          <RunCounters entry={latest} />
        </>
      )}
    </Panel>
  );
}

function RunHistoryPanel({ groupId, view }: RunHistoryPanelProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={copy.import.runHistory}>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {copy.import.runFileNote}
      </Paragraph>
      <DataView
        columns={runColumns(groupId, view.fileIds)}
        name="imports"
        rowKey={(entry) => contentKey(entry)}
        rows={view.runs}
      />
    </Panel>
  );
}

function FormatDialog({ isOpen, onOpenChange }: FormatDialogProps): ReactNode {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      route={DialogName.LIST_FORMAT}
      title={copy.import.expectedFormat}
    >
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {expectedFormatText(caixaHeadings.length)}
      </Paragraph>
      <FormatList />
    </Dialog>
  );
}

type FormatDialogProps = { isOpen: boolean; onOpenChange: (isOpen: boolean) => void };

type ImportContentProps = { groupId: string; onChanged: () => void; view: ImportHistoryView };

type LastCheckPanelProps = { view: ImportHistoryView };

type LastRunPanelProps = { latest: ImportHistoryView['runs'][number] | null };

type RunHistoryPanelProps = { groupId: string; view: ImportHistoryView };
