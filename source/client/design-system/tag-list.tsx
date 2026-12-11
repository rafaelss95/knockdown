import type { ReactNode } from 'react';
import { Text, TextSize } from '#source/client/design-system/typography.tsx';

export function TagList(props: TagListProps): ReactNode {
  return (
    <ul className="tag-list">
      {props.tags.map((tag) => (
        <li className="tag" key={tag}>
          <Text size={TextSize.BODY}>{tag}</Text>
        </li>
      ))}
    </ul>
  );
}

type TagListProps = {
  tags: readonly string[];
};
