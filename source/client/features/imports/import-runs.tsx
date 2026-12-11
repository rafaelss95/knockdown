import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view.tsx';
import type { FeedEntry } from '#source/contract/shared.ts';
import { importFilePath } from '#source/client/api/groups.ts';
import { caixaHeadings, copy } from '#source/client/copy.ts';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list.tsx';
import {
  Menu,
  MenuAction,
  MenuAlignment,
  MenuNote,
  MenuTriggerLook,
} from '#source/client/design-system/menu.tsx';
import { TagList } from '#source/client/design-system/tag-list.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';
import { formatShortMoment } from '#source/client/format.ts';

export function ManualImportMenu(props: ManualImportMenuProps): ReactNode {
  return (
    <Menu
      align={MenuAlignment.END}
      icon={IconKind.FILE_UP}
      label={copy.manualImport}
      look={MenuTriggerLook.BUTTON}
    >
      <MenuAction description={copy.sendCsvNote} icon={IconKind.UPLOAD} onClick={props.onSend}>
        {copy.sendCsv}
      </MenuAction>
      <MenuAction
        description={copy.expectedFormatNote}
        icon={IconKind.LIST_CHECKS}
        onClick={props.onFormat}
      >
        {copy.expectedFormat}
      </MenuAction>
      <MenuNote>{copy.manualImportNote}</MenuNote>
    </Menu>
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
          <TextLink
            href={importFilePath(groupId, fileId)}
            icon={IconKind.DOWNLOAD}
            size={TextSize.SMALL}
            tone={TextTone.SOFT}
          >
            {copy.downloadFile}
          </TextLink>
        ) : null;
      },
    },
  ];
}

export function RunCounters(props: RunCountersProps): ReactNode {
  return (
    <DefinitionList look={DefinitionLook.GRID}>
      <RunCounter count={countIn(props.entry, 'created')} label={copy.changesNew} />
      <RunCounter count={countIn(props.entry, 'changed')} label={copy.changesChanged} />
      <RunCounter count={countIn(props.entry, 'unchanged')} label={copy.lotsUnchanged} />
      <RunCounter count={countIn(props.entry, 'delisted')} label={copy.changesDelisted} />
      <RunCounter count={countIn(props.entry, 'rejected')} label={copy.changesRejected} />
    </DefinitionList>
  );
}

export function FormatList(): ReactNode {
  return <TagList tags={caixaHeadings} />;
}

function RunCounter(props: RunCounterProps): ReactNode {
  return (
    <Definition
      term={
        <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.label}
        </Text>
      }
    >
      <Text isNumeric size={TextSize.TITLE} weight={TextWeight.BOLD}>
        {props.count}
      </Text>
    </Definition>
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
