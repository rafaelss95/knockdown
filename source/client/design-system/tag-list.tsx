import type { ReactNode } from 'react';
import { Space } from '#source/client/design-system/layout.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Text, TextSize } from '#source/client/design-system/typography.tsx';

export function TagList(props: TagListProps): ReactNode {
  return (
    <List gap={Space.SMALL} look={ListLook.TAGS}>
      {props.tags.map((tag) => (
        <ListItem key={tag}>
          <Text size={TextSize.BODY}>{tag}</Text>
        </ListItem>
      ))}
    </List>
  );
}

type TagListProps = {
  tags: readonly string[];
};
