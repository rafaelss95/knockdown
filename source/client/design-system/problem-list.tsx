import type { ReactNode } from 'react';
import { problemText } from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function ProblemList(props: ProblemListProps): ReactNode {
  return props.problems.length > 0 ? (
    <ul className="stack" role="alert">
      {props.problems.map((problem) => (
        <li key={problem} className="problem">
          <Icon kind={IconKind.ALERT} />
          <span>{problemText(problem)}</span>
        </li>
      ))}
    </ul>
  ) : null;
}

type ProblemListProps = {
  problems: readonly string[];
};
