import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { Task } from '#source/domain/tasks.ts';
import {
  copy,
  taskEffectLabel,
  taskEvidenceText,
  taskReasonText,
  taskText,
} from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { contentKey } from '#source/client/keys.ts';
import { taskEffects } from '#source/domain/tasks.ts';

export function TasksPanel(props: TasksPanelProps): ReactNode {
  const nameOf = (personId: string): string =>
    props.view.people.find((person) => person.id === personId)?.displayName ?? '';
  return (
    <section aria-labelledby="tasks-title" className="panel">
      <h2 id="tasks-title">{copy.tasks}</h2>
      <ul className="task-list">
        {props.view.analysis.tasks.map((task) => (
          <li className="task-row" data-critical={String(task.isCritical)} key={contentKey(task)}>
            <Icon kind={IconKind.ALERT} />
            <div className="task-text">
              <p className="task-title">{taskText(task)}</p>
              <p className="task-note">
                {copy.taskReason}: {taskReasonText(task.kind)} {copy.taskNeeds}:{' '}
                {taskEvidenceText(task.kind)} {copy.suggestedPerson}:{' '}
                {nameOf(task.suggestedPersonId)}. {taskEffectsText(task)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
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
