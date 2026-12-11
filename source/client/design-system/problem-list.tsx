import type { ReactNode } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { Icon, IconKind } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem } from '#source/client/design-system/list';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';

export function ProblemList(props: ProblemListProps): ReactNode {
  return props.problems.length > 0 ? (
    <List isAlert>
      {props.problems.map((problem) => (
        <ListItem key={problem}>
          <Stack align={Alignment.START} direction={Direction.ROW} gap={Space.SMALL}>
            <Text tone={TextTone.DANGER}>
              <Icon kind={IconKind.ALERT} />
            </Text>
            <Text size={TextSize.BODY} tone={TextTone.DANGER}>
              {designText().problemText(problem)}
            </Text>
          </Stack>
        </ListItem>
      ))}
    </List>
  ) : null;
}

type ProblemListProps = {
  problems: readonly string[];
};
