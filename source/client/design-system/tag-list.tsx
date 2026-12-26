import type { ReactNode } from 'react';
import { Space } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Text, TextSize } from '#source/client/design-system/typography';

export function TagList(props: TagListProps): ReactNode {
  return (
    <List.Root gap={Space.SMALL} look={ListLook.TAGS}>
      {props.tags.map((tag) => (
        <List.Item key={tag}>
          <Text size={TextSize.BODY}>{tag}</Text>
        </List.Item>
      ))}
    </List.Root>
  );
}

type TagListProps = { tags: ReadonlyArray<string> };
