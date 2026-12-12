import type { ReactNode } from 'react';
import { useId } from 'react';
import { Group, GroupLook } from '#source/client/design-system/form';
import { ColumnSize, Grid, Space, Stack } from '#source/client/design-system/layout';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import {
  Heading,
  HeadingLevel,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

export function FormSection(props: FormSectionProps): ReactNode {
  const titleId = useId();
  return (
    <Surface element={SurfaceElement.SECTION} labelledBy={titleId} look={SurfaceLook.CARD}>
      <Stack gap={Space.MEDIUM}>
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
      </Stack>
    </Surface>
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
      <Stack gap={Space.MEDIUM}>{props.children}</Stack>
    </Group>
  );
}

export function FieldRow(props: FieldRowProps): ReactNode {
  return (
    <Grid columnSize={ColumnSize.SMALL} gap={Space.LARGE}>
      {props.children}
    </Grid>
  );
}

type FormSectionProps = {
  readonly children: ReactNode;
  readonly isTitleHidden?: boolean | undefined;
  readonly title: string;
};

type FieldsetProps = { readonly children: ReactNode; readonly legend: string };

type FieldRowProps = { readonly children: ReactNode };
