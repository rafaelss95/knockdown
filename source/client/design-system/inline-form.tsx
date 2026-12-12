import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms';
import { Form, FormLook } from '#source/client/design-system/form';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography';

export function InlineForm(props: InlineFormProps): ReactNode {
  return (
    <Form look={FormLook.INLINE} onSubmit={props.onSubmit}>
      {props.children}
    </Form>
  );
}

export function ValueBox(props: ValueBoxProps): ReactNode {
  return (
    <Surface element={SurfaceElement.SPAN} look={SurfaceLook.OUTLINE}>
      <Status isNumeric size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
        {props.children}
      </Status>
    </Surface>
  );
}

type InlineFormProps = {
  readonly children: ReactNode;
  readonly onSubmit: (event: FormSubmit) => void;
};

type ValueBoxProps = { readonly children: ReactNode };
