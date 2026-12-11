import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { GroupLotsView } from '#source/contract/api.ts';
import { loadGroupLots } from '#source/client/api/groups.ts';
import { copy } from '#source/client/copy.ts';
import { DataTable } from '#source/client/design-system/data-table.tsx';
import { ModalDialog } from '#source/client/design-system/dialog.tsx';
import { Loaded } from '#source/client/design-system/loaded.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { Text, TextTone } from '#source/client/design-system/text.tsx';
import { TitledPanel } from '#source/client/design-system/titled-panel.tsx';
import {
  countIn,
  FormatList,
  ManualImportMenu,
  RunCounters,
  runColumns,
  textIn,
} from '#source/client/features/imports/import-runs.tsx';
import { UploadForm } from '#source/client/features/imports/import-upload.tsx';
import { formatShortMoment } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ActivityKind } from '#source/contract/shared.ts';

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
      <TitledPanel title={copy.listDownload}>
        <Text tone={TextTone.NOTE}>
          {check == null
            ? copy.emptyActivity
            : `${formatShortMoment(check.activity.createdAt)} · ${textIn(check, 'state')} · ${
                countIn(check, 'isAvailable') === 1 ? copy.listAvailable : copy.listRefused
              }`}
        </Text>
      </TitledPanel>
      <TitledPanel title={copy.lastRun}>
        {latest == null ? (
          <Text tone={TextTone.NOTE}>{copy.emptyActivity}</Text>
        ) : (
          <>
            <Text tone={TextTone.NOTE}>
              {formatShortMoment(latest.activity.createdAt)} · {textIn(latest, 'origin')}
            </Text>
            <RunCounters entry={latest} />
          </>
        )}
      </TitledPanel>
      {runs.length > 0 ? (
        <TitledPanel title={copy.runHistory}>
          <Text tone={TextTone.NOTE}>{copy.runFileNote}</Text>
          <DataTable
            columns={runColumns(props.groupId, props.view.importFileIds)}
            name="imports"
            rowKey={(entry) => contentKey(entry.activity)}
            rows={runs}
          />
        </TitledPanel>
      ) : null}
      <ModalDialog
        isCloseShown={false}
        isOpen={isSending}
        onOpenChange={setIsSending}
        title={copy.sendCsv}
      >
        <UploadForm
          groupId={props.groupId}
          onCancel={() => setIsSending(false)}
          onDone={props.onChanged}
        />
      </ModalDialog>
      <ModalDialog
        isOpen={isFormatShown}
        onOpenChange={setIsFormatShown}
        title={copy.expectedFormat}
      >
        <Text tone={TextTone.NOTE}>{copy.expectedFormatNote}</Text>
        <FormatList />
      </ModalDialog>
    </>
  );
}

type ImportContentProps = {
  groupId: string;
  onChanged: () => void;
  view: GroupLotsView;
};
