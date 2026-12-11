import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';
import { Form, FormLook } from '#source/client/design-system/form.tsx';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography.tsx';

export function InlineForm(props: InlineFormProps): ReactNode {
  return (
    <Form look={FormLook.INLINE} onSubmit={props.onSubmit}>
      {props.children}
    </Form>
  );
}

export function ValueBox(props: ValueBoxProps): ReactNode {
  return (
    <Box element={BoxElement.SPAN} look={BoxLook.VALUE}>
      <Status isNumeric size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
        {props.children}
      </Status>
    </Box>
  );
}

type InlineFormProps = {
  children: ReactNode;
  onSubmit: (event: FormSubmit) => void;
};

type ValueBoxProps = {
  children: ReactNode;
};
