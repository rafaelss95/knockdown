import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { designText } from '#source/client/design-system/design-text';
import { useIsInsideForm } from '#source/client/design-system/form-scope';
import { AlertIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { useNotify } from '#source/client/design-system/toast';
import { Tone } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

export function ProblemList(props: ProblemListProps): ReactNode {
  const isInsideForm = useIsInsideForm();
  const notify = useNotify();
  const shownText = useRef('');
  const text = props.problems.map((problem) => designText().problemText(problem)).join(' ');
  useEffect(() => {
    if (isInsideForm) {
      return;
    }
    if (text.length > 0 && text !== shownText.current) {
      notify(text, Tone.DANGER);
    }
    shownText.current = text;
  }, [isInsideForm, notify, text]);
  if (!isInsideForm) {
    return null;
  }
  return props.problems.length > 0 ? (
    <List.Root isAnnounced>
      {props.problems.map((problem) => (
        <List.Item key={problem}>
          <Stack align={Alignment.START} direction={Direction.ROW} gap={Space.SMALL}>
            <Text tone={Tone.DANGER}>
              <AlertIcon />
            </Text>
            <Text size={TextSize.BODY} tone={Tone.DANGER}>
              {designText().problemText(problem)}
            </Text>
          </Stack>
        </List.Item>
      ))}
    </List.Root>
  ) : null;
}

type ProblemListProps = { problems: ReadonlyArray<string> };
