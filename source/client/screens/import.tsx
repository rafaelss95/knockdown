import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { ImportOutcome } from '#source/client/list-import-job.ts';
import type { DataColumn } from '#source/client/parts/data-table.tsx';
import type { GroupLotsView, ImportResultView } from '#source/contract/api.ts';
import type { FeedEntry } from '#source/contract/shared.ts';
import { importFilePath, loadGroupLots } from '#source/client/api/groups.ts';
import { caixaHeadings, copy, rowProblemLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formatShortMoment } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { ImportEnd, importListInParts } from '#source/client/list-import-job.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import {
  Button,
  ButtonContent,
  ButtonSize,
  ButtonTone,
  buttonLook,
} from '#source/client/parts/button.tsx';
import { DataTable } from '#source/client/parts/data-table.tsx';
import { ModalDialog } from '#source/client/parts/dialog.tsx';
import { FileField } from '#source/client/parts/fields/file-field.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { ListProblem, RowProblem } from '#source/contract/list-import.ts';
import { ActivityKind } from '#source/contract/shared.ts';

const MENU_OFFSET_IN_PIXELS = 6;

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
      <section aria-labelledby="download-title" className="panel">
        <h2 id="download-title">{copy.listDownload}</h2>
        <p className="panel-note">
          {check == null
            ? copy.emptyActivity
            : `${formatShortMoment(check.activity.createdAt)} · ${textIn(check, 'state')} · ${
                countIn(check, 'isAvailable') === 1 ? copy.listAvailable : copy.listRefused
              }`}
        </p>
      </section>
      <section aria-labelledby="last-run-title" className="panel">
        <h2 id="last-run-title">{copy.lastRun}</h2>
        {latest == null ? (
          <p className="panel-note">{copy.emptyActivity}</p>
        ) : (
          <>
            <p className="panel-note">
              {formatShortMoment(latest.activity.createdAt)} · {textIn(latest, 'origin')}
            </p>
            <dl className="run-counters">
              <RunCounter count={countIn(latest, 'created')} label={copy.changesNew} />
              <RunCounter count={countIn(latest, 'changed')} label={copy.changesChanged} />
              <RunCounter count={countIn(latest, 'unchanged')} label={copy.lotsUnchanged} />
              <RunCounter count={countIn(latest, 'delisted')} label={copy.changesDelisted} />
              <RunCounter count={countIn(latest, 'rejected')} label={copy.changesRejected} />
            </dl>
          </>
        )}
      </section>
      {runs.length > 0 ? (
        <section aria-labelledby="runs-title" className="panel">
          <h2 id="runs-title">{copy.runHistory}</h2>
          <p className="panel-note">{copy.runFileNote}</p>
          <DataTable
            columns={runColumns(props.groupId, props.view.importFileIds)}
            name="imports"
            rowKey={(entry) => contentKey(entry.activity)}
            rows={runs}
          />
        </section>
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
        <p className="panel-note">{copy.expectedFormatNote}</p>
        <ul className="format-list">
          {caixaHeadings.map((heading) => (
            <li key={heading}>{heading}</li>
          ))}
        </ul>
      </ModalDialog>
    </>
  );
}

function ManualImportMenu(props: ManualImportMenuProps): ReactNode {
  const look = buttonLook(undefined, ButtonSize.SMALL);
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={look.className} data-size={look.size}>
        <ButtonContent icon={IconKind.FILE_UP} trailingIcon={IconKind.CHEVRON_DOWN}>
          {copy.manualImport}
        </ButtonContent>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" className="menu-positioner" sideOffset={MENU_OFFSET_IN_PIXELS}>
          <Menu.Popup className="menu-panel import-menu">
            <Menu.Item className="import-choice" onClick={props.onSend}>
              <Icon kind={IconKind.UPLOAD} />
              <span className="import-choice-text">
                <span className="import-choice-name">{copy.sendCsv}</span>
                <span className="panel-note">{copy.sendCsvNote}</span>
              </span>
            </Menu.Item>
            <Menu.Item className="import-choice" onClick={props.onFormat}>
              <Icon kind={IconKind.LIST_CHECKS} />
              <span className="import-choice-text">
                <span className="import-choice-name">{copy.expectedFormat}</span>
                <span className="panel-note">{copy.expectedFormatNote}</span>
              </span>
            </Menu.Item>
            <p className="import-menu-note">{copy.manualImportNote}</p>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function UploadForm(props: UploadFormProps): ReactNode {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>({ lineCount: 1, sentLineCount: 0 });
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const submit = async (event: FormSubmit): Promise<void> => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form instanceof HTMLFormElement ? form.querySelector('input') : null;
    const file = input?.files?.[0] ?? null;
    if (file == null || isRunning) {
      return;
    }
    setIsRunning(true);
    setOutcome(null);
    const ended = await importListInParts({
      bytes: new Uint8Array(await file.arrayBuffer()),
      groupId: props.groupId,
      onProgress: (sentLineCount, lineCount) => {
        setProgress({ lineCount, sentLineCount });
      },
      origin: file.name,
      pause: async (milliseconds) => {
        await new Promise((resolve) => {
          setTimeout(resolve, milliseconds);
        });
      },
    });
    setOutcome(ended);
    setIsRunning(false);
    if (ended.result != null) {
      props.onDone();
    }
  };
  return (
    <div className="dialog-form">
      {outcome?.end === ImportEnd.REFUSED ? (
        <ForeignListPanel problem={outcome?.problem ?? ''} />
      ) : null}
      {outcome?.result == null ? null : <ImportResult result={outcome.result} />}
      {outcome?.end === ImportEnd.STOPPED ? (
        <section aria-labelledby="stopped-title" className="notice" role="alert">
          <h3 id="stopped-title">{copy.importStoppedTitle}</h3>
          <p>{copy.importStoppedHelp}</p>
        </section>
      ) : null}
      <form className="dialog-form" onSubmit={submit}>
        <FileField accept=".csv,text/csv" isRequired label={copy.importFile} name="file" />
        {isRunning ? (
          <div className="field-group">
            <label className="field-label" htmlFor="import-progress">
              {copy.importProgress}
            </label>
            <progress
              className="progress"
              id="import-progress"
              max={progress.lineCount}
              value={progress.sentLineCount}
            />
          </div>
        ) : null}
        <div className="dialog-actions">
          <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
            {outcome?.result == null ? copy.cancel : copy.close}
          </Button>
          <Button isBusy={isRunning} isSubmit>
            {copy.import}
          </Button>
        </div>
      </form>
    </div>
  );
}

function runColumns(groupId: string, keptIds: readonly string[]): readonly DataColumn<FeedEntry>[] {
  return [
    { label: copy.runWhen, value: (entry) => formatShortMoment(entry.activity.createdAt) },
    { isNumber: true, label: copy.runNew, value: (entry) => countIn(entry, 'created') },
    { isNumber: true, label: copy.runChanged, value: (entry) => countIn(entry, 'changed') },
    { isNumber: true, label: copy.runDelisted, value: (entry) => countIn(entry, 'delisted') },
    { isNumber: true, label: copy.runRejected, value: (entry) => countIn(entry, 'rejected') },
    { label: copy.runNotes, value: (entry) => textIn(entry, 'origin') },
    {
      label: copy.runFile,
      value: (entry) => {
        const fileId = textIn(entry, 'fileId');
        return keptIds.includes(fileId) ? (
          <a className="text-link" href={importFilePath(groupId, fileId)}>
            <Icon kind={IconKind.DOWNLOAD} />
            {copy.downloadFile}
          </a>
        ) : null;
      },
    },
  ];
}

function RunCounter(props: RunCounterProps): ReactNode {
  return (
    <div className="run-counter">
      <dt>{props.label}</dt>
      <dd>{props.count}</dd>
    </div>
  );
}

function countIn(entry: FeedEntry, key: string): number {
  return Number(entry.activity.detail[key] ?? 0);
}

function textIn(entry: FeedEntry, key: string): string {
  return String(entry.activity.detail[key] ?? '');
}

function ForeignListPanel(props: ForeignListPanelProps): ReactNode {
  return enumValue(Object.values(ListProblem), props.problem) ? (
    <section aria-labelledby="foreign-title" className="panel" role="alert">
      <h2 id="foreign-title">{copy.foreignListTitle}</h2>
      <p>{copy.foreignListHelp}</p>
      <p>{caixaHeadings.join(', ')}</p>
    </section>
  ) : null;
}

function ImportResult(props: ImportResultProps): ReactNode {
  const figures = (): readonly ResultFigure[] => [
    { count: props.result.summary.created, label: copy.lotsCreated },
    { count: props.result.summary.changed, label: copy.lotsChanged },
    { count: props.result.summary.unchanged, label: copy.lotsUnchanged },
    { count: props.result.summary.delisted, label: copy.lotsDelisted },
    { count: props.result.summary.skipped, label: copy.lotsSkipped },
    { count: props.result.rejectedRows.length, label: copy.rejectedRows },
  ];
  return (
    <>
      <section aria-labelledby="result-title" className="panel">
        <h2 id="result-title">{copy.importResult}</h2>
        <dl className="figures">
          {figures().map((figure) => (
            <div key={contentKey(figure)} className="figure-item">
              <dt>{figure.label}</dt>
              <dd>{figure.count}</dd>
            </div>
          ))}
        </dl>
      </section>
      {props.result.rejectedRows.length > 0 ? (
        <section aria-labelledby="rejected-title" className="panel">
          <h2 id="rejected-title">{copy.rejectedRows}</h2>
          <p className="muted">{copy.rejectedRowsHelp}</p>
          <ul className="stack">
            {props.result.rejectedRows.map((row) => (
              <li key={contentKey(row)}>
                {copy.fileLine} {row.lineNumber}: {rowProblemText(row.problem)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function rowProblemText(problem: string): string {
  const known = enumValue(Object.values(RowProblem), problem);
  return known == null ? problem : rowProblemLabel(known);
}

type ForeignListPanelProps = {
  problem: string;
};

type ImportContentProps = {
  groupId: string;
  onChanged: () => void;
  view: GroupLotsView;
};

type ImportProgress = {
  lineCount: number;
  sentLineCount: number;
};

type ImportResultProps = {
  result: ImportResultView;
};

type ManualImportMenuProps = {
  onFormat: () => void;
  onSend: () => void;
};

type ResultFigure = {
  count: number;
  label: string;
};

type RunCounterProps = {
  count: number;
  label: string;
};

type UploadFormProps = {
  groupId: string;
  onCancel: () => void;
  onDone: () => void;
};
