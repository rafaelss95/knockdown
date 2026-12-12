import type { ReactNode } from 'react';
import type { BreadcrumbTrail } from '#source/client/design-system/breadcrumb';
import { Breadcrumb } from '#source/client/design-system/breadcrumb';
import { Space, Stack } from '#source/client/design-system/layout';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

export function DocumentSheet(props: DocumentSheetProps): ReactNode {
  return (
    <Surface element={SurfaceElement.ARTICLE} look={SurfaceLook.DOCUMENT}>
      {props.children}
    </Surface>
  );
}

export function ReadingSheet(props: DocumentSheetProps): ReactNode {
  return (
    <Surface element={SurfaceElement.ARTICLE} look={SurfaceLook.READING}>
      {props.children}
    </Surface>
  );
}

export function DocumentHeader(props: DocumentHeaderProps): ReactNode {
  return (
    <Surface element={SurfaceElement.HEADER} look={SurfaceLook.DOCUMENT_HEAD}>
      <Stack gap={Space.XSMALL}>
        <Breadcrumb label={props.title} trail={props.breadcrumb} />
        <Heading level={HeadingLevel.ONE} size={TextSize.TITLE} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {props.subtitle}
        </Paragraph>
      </Stack>
      <Surface element={SurfaceElement.DIV} look={SurfaceLook.DOCUMENT_META}>
        {props.meta}
      </Surface>
    </Surface>
  );
}

export function PrintSection(props: PrintSectionProps): ReactNode {
  return (
    <Stack gap={Space.NONE} isPrintHidden={props.isHidden}>
      {props.children}
    </Stack>
  );
}

type DocumentSheetProps = { readonly children: ReactNode };

type DocumentHeaderProps = {
  readonly breadcrumb: BreadcrumbTrail;
  readonly meta: ReactNode;
  readonly subtitle: string;
  readonly title: string;
};

type PrintSectionProps = { readonly children: ReactNode; readonly isHidden: boolean };
