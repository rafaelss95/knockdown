import type { ReactNode } from 'react';
import { problemText } from '#source/client/copy.ts';

export function ProblemList(props: ProblemListProps): ReactNode {
  return props.problems.length > 0 ? (
    <ul className="stack" role="alert">
      {props.problems.map((problem) => (
        <li key={problem} className="warning">
          {problemText(problem)}
        </li>
      ))}
    </ul>
  ) : null;
}

type ProblemListProps = {
  problems: readonly string[];
};
