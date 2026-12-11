import type { ReactNode } from 'react';
import { useId } from 'react';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';
import { Group, GroupLook } from '#source/client/design-system/form.tsx';
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';

export function FormSection(props: FormSectionProps): ReactNode {
  const titleId = useId();
  return (
    <Box element={BoxElement.SECTION} labelledBy={titleId} look={BoxLook.FORM_SECTION}>
      <Heading
        id={titleId}
        isLabel
        isReaderOnly={props.isTitleHidden === true}
        level={HeadingLevel.THREE}
        size={TextSize.TINY}
        tone={TextTone.SOFT}
        weight={TextWeight.SEMIBOLD}
      >
        {props.title}
      </Heading>
      {props.children}
    </Box>
  );
}

export function Fieldset(props: FieldsetProps): ReactNode {
  return (
    <Group
      legend={
        <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.legend}
        </Text>
      }
      look={GroupLook.FIELDS}
    >
      <Box look={BoxLook.GROUP_ITEMS}>{props.children}</Box>
    </Group>
  );
}

export function FieldRow(props: FieldRowProps): ReactNode {
  return <Box look={BoxLook.FIELD_ROW}>{props.children}</Box>;
}

type FormSectionProps = {
  children: ReactNode;
  isTitleHidden?: boolean | undefined;
  title: string;
};

type FieldsetProps = {
  children: ReactNode;
  legend: string;
};

type FieldRowProps = {
  children: ReactNode;
};
