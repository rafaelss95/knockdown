import type { ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import type { DataColumn } from '#source/client/design-system/data-view.tsx';
import type { FeedEntry } from '#source/contract/shared.ts';
import { importFilePath } from '#source/client/api/groups.ts';
import { caixaHeadings, copy } from '#source/client/copy.ts';
import { ButtonContent, ButtonSize, buttonLook } from '#source/client/design-system/button.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { formatShortMoment } from '#source/client/format.ts';

const MENU_OFFSET_IN_PIXELS = 6;

export function ManualImportMenu(props: ManualImportMenuProps): ReactNode {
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

export function runColumns(
  groupId: string,
  keptIds: readonly string[],
): readonly DataColumn<FeedEntry>[] {
  return [
    { label: copy.runWhen, value: (entry) => formatShortMoment(entry.activity.createdAt) },
    { isNumeric: true, label: copy.runNew, value: (entry) => countIn(entry, 'created') },
    { isNumeric: true, label: copy.runChanged, value: (entry) => countIn(entry, 'changed') },
    { isNumeric: true, label: copy.runDelisted, value: (entry) => countIn(entry, 'delisted') },
    { isNumeric: true, label: copy.runRejected, value: (entry) => countIn(entry, 'rejected') },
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

export function RunCounters(props: RunCountersProps): ReactNode {
  return (
    <dl className="run-counters">
      <RunCounter count={countIn(props.entry, 'created')} label={copy.changesNew} />
      <RunCounter count={countIn(props.entry, 'changed')} label={copy.changesChanged} />
      <RunCounter count={countIn(props.entry, 'unchanged')} label={copy.lotsUnchanged} />
      <RunCounter count={countIn(props.entry, 'delisted')} label={copy.changesDelisted} />
      <RunCounter count={countIn(props.entry, 'rejected')} label={copy.changesRejected} />
    </dl>
  );
}

export function FormatList(): ReactNode {
  return (
    <ul className="format-list">
      {caixaHeadings.map((heading) => (
        <li key={heading}>{heading}</li>
      ))}
    </ul>
  );
}

function RunCounter(props: RunCounterProps): ReactNode {
  return (
    <div className="run-counter">
      <dt>{props.label}</dt>
      <dd>{props.count}</dd>
    </div>
  );
}

export function countIn(entry: FeedEntry, key: string): number {
  return Number(entry.activity.detail[key] ?? 0);
}

export function textIn(entry: FeedEntry, key: string): string {
  return String(entry.activity.detail[key] ?? '');
}

type ManualImportMenuProps = {
  onFormat: () => void;
  onSend: () => void;
};

type RunCounterProps = {
  count: number;
  label: string;
};

type RunCountersProps = {
  entry: FeedEntry;
};
