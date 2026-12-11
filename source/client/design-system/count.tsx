import type { ReactNode } from 'react';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export function Count(props: CountProps): ReactNode {
  return (
    <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
      <Text
        isNumeric
        size={TextSize.BODY}
        tone={props.isAlarming === true ? TextTone.DANGER : TextTone.DEFAULT}
        weight={TextWeight.SEMIBOLD}
      >
        {props.value}
      </Text>{' '}
      {props.label}
    </Text>
  );
}

type CountProps = {
  isAlarming?: boolean | undefined;
  label: string;
  value: string;
};
