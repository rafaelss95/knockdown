import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { Task } from '#source/domain/tasks';
import {
  copy,
  taskEffectLabel,
  taskEvidenceText,
  taskReasonText,
  taskText,
} from '#source/client/copy';
import { Icon, IconKind, IconTone } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Paragraph, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import { contentKey } from '#source/client/keys';
import { taskEffects } from '#source/domain/tasks';

export function TasksPanel(props: TasksPanelProps): ReactNode {
  const nameOf = (personId: string): string =>
    props.view.people.find((person) => person.id === personId)?.displayName ?? '';
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.tasks}>
      <List gap={Space.MEDIUM} look={ListLook.BOXED}>
        {props.view.analysis.tasks.map((task) => (
          <ListItem key={contentKey(task)}>
            <Stack align={Alignment.START} direction={Direction.ROW} gap={Space.MEDIUM}>
              <Icon
                kind={IconKind.ALERT}
                tone={task.isCritical ? IconTone.HIGHLIGHT : IconTone.SOFT}
              />
              <Stack gap={Space.XXSMALL}>
                <Paragraph size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
                  {taskText(task)}
                </Paragraph>
                <Paragraph size={TextSize.CAPTION} tone={TextTone.SOFT}>
                  {copy.taskReason}: {taskReasonText(task.kind)} {copy.taskNeeds}:{' '}
                  {taskEvidenceText(task.kind)} {copy.suggestedPerson}:{' '}
                  {nameOf(task.suggestedPersonId)}. {taskEffectsText(task)}
                </Paragraph>
              </Stack>
            </Stack>
          </ListItem>
        ))}
      </List>
    </Panel>
  );
}

function taskEffectsText(task: Task): string {
  const effects = taskEffects(task);
  if (effects.length === 0) {
    return '';
  }
  return `${copy.taskAffects}: ${effects.map((effect) => taskEffectLabel(effect)).join(', ')}.`;
}

type TasksPanelProps = {
  view: LotPageView;
};
