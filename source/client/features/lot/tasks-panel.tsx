import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { AnalyzedTask } from '#source/domain/tasks';
import { AlertIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize, TextWeight } from '#source/client/design-system/typography';
import { contentKey } from '#source/client/keys';
import { taskEffectLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { taskEvidenceText, taskReasonText, taskText } from '#source/client/texts/task-texts';

export function TasksPanel(props: TasksPanelProps): ReactNode {
  const nameOf = (personId: string): string =>
    props.view.people.find((person) => person.id === personId)?.displayName ?? '';
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.task.title}>
      <List.Root gap={Space.MEDIUM} look={ListLook.BOXED}>
        {props.view.analysis.tasks.map((task) => (
          <List.Item key={contentKey(task)}>
            <Stack align={Alignment.START} direction={Direction.ROW} gap={Space.MEDIUM}>
              <AlertIcon tone={task.isCritical ? Tone.WARNING : Emphasis.SOFT} />
              <Stack gap={Space.XXSMALL}>
                <Paragraph size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
                  {taskText(task)}
                </Paragraph>
                <Paragraph size={TextSize.CAPTION} tone={Emphasis.SOFT}>
                  {screenCopy.task.reason}: {taskReasonText(task.kind)} {screenCopy.task.needs}:{' '}
                  {taskEvidenceText(task.kind)} {screenCopy.review.suggestedPerson}:{' '}
                  {nameOf(task.suggestedPersonId)}. {taskEffectsText(task)}
                </Paragraph>
              </Stack>
            </Stack>
          </List.Item>
        ))}
      </List.Root>
    </Panel>
  );
}

function taskEffectsText(task: AnalyzedTask): string | null {
  if (task.effects.length === 0) {
    return null;
  }
  return `${screenCopy.task.affects}: ${task.effects.map((effect) => taskEffectLabel(effect)).join(', ')}.`;
}

type TasksPanelProps = { view: LotPageView };
