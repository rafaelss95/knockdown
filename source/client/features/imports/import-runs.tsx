import type { ReactNode } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { FeedEntry } from '#source/contract/shared';
import { importFilePath } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import {
  DownloadIcon,
  FileUpIcon,
  ListChecksIcon,
  UploadIcon,
} from '#source/client/design-system/icon';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import {
  Menu,
  MenuAction,
  MenuAlignment,
  MenuNote,
  MenuTriggerLook,
} from '#source/client/design-system/menu';
import { TagList } from '#source/client/design-system/tag-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { formatShortMoment } from '#source/client/format';
import { caixaHeadings } from '#source/client/texts/content';

export function ManualImportMenu(props: ManualImportMenuProps): ReactNode {
  return (
    <Menu
      align={MenuAlignment.END}
      icon={FileUpIcon}
      label={copy.import.manual}
      look={MenuTriggerLook.BUTTON}
    >
      <MenuAction description={copy.import.sendCsvNote} icon={UploadIcon} onClick={props.onSend}>
        {copy.import.sendCsv}
      </MenuAction>
      <MenuAction
        description={copy.import.expectedFormatNote}
        icon={ListChecksIcon}
        onClick={props.onFormat}
      >
        {copy.import.expectedFormat}
      </MenuAction>
      <MenuNote>{copy.import.manualNote}</MenuNote>
    </Menu>
  );
}

export function runColumns(
  groupId: string,
  keptIds: readonly string[],
): readonly DataColumn<FeedEntry>[] {
  return [
    { label: copy.import.runWhen, value: (entry) => formatShortMoment(entry.activity.createdAt) },
    { isNumeric: true, label: copy.import.runNew, value: (entry) => countIn(entry, 'created') },
    { isNumeric: true, label: copy.import.runChanged, value: (entry) => countIn(entry, 'changed') },
    {
      isNumeric: true,
      label: copy.import.runDelisted,
      value: (entry) => countIn(entry, 'delisted'),
    },
    {
      isNumeric: true,
      label: copy.import.runRejected,
      value: (entry) => countIn(entry, 'rejected'),
    },
    { label: copy.import.runNotes, value: (entry) => textIn(entry, 'origin') },
    {
      label: copy.import.runFile,
      value: (entry) => {
        const fileId = textIn(entry, 'fileId');
        return keptIds.includes(fileId) ? (
          <TextLink
            href={importFilePath(groupId, fileId)}
            icon={DownloadIcon}
            size={TextSize.SMALL}
            tone={Emphasis.SOFT}
          >
            {copy.action.downloadFile}
          </TextLink>
        ) : null;
      },
    },
  ];
}

export function RunCounters(props: RunCountersProps): ReactNode {
  return (
    <DefinitionList look={DefinitionLook.GRID}>
      <RunCounter count={countIn(props.entry, 'created')} label={copy.import.changesNew} />
      <RunCounter count={countIn(props.entry, 'changed')} label={copy.import.changesChanged} />
      <RunCounter count={countIn(props.entry, 'unchanged')} label={copy.import.lotsUnchanged} />
      <RunCounter count={countIn(props.entry, 'delisted')} label={copy.import.changesDelisted} />
      <RunCounter count={countIn(props.entry, 'rejected')} label={copy.import.changesRejected} />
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
        <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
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

type ManualImportMenuProps = { onFormat: () => void; onSend: () => void };

type RunCounterProps = { count: number; label: string };

type RunCountersProps = { entry: FeedEntry };
