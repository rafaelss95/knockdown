import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import type { Task } from '#source/domain/tasks.ts';
import {
  copy,
  taskEffectLabel,
  taskEvidenceText,
  taskReasonText,
  taskText,
} from '#source/client/copy.ts';
import { taskEffects } from '#source/domain/tasks.ts';

export function TasksPanel(props: TasksPanelProps): JSX.Element {
  const nameOf = (personId: string): string =>
    props.view.people.find((person) => person.id === personId)?.displayName ?? '';
  return (
    <section aria-labelledby="tasks-title" class="panel">
      <h2 id="tasks-title">{copy.tasks}</h2>
      <ul class="stack">
        <For each={props.view.analysis.tasks}>
          {(task) => (
            <li>
              <p data-critical={String(task.isCritical)}>{taskText(task)}</p>
              <p class="muted">
                {copy.taskReason}: {taskReasonText(task.kind)} {copy.taskNeeds}:{' '}
                {taskEvidenceText(task.kind)} {copy.suggestedPerson}:{' '}
                {nameOf(task.suggestedPersonId)}. {taskEffectsText(task)}
              </p>
            </li>
          )}
        </For>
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
