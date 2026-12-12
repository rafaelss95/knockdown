import type { ReactNode } from 'react';
import { ReadingSheet } from '#source/client/design-system/document-sheet';
import { Space, Stack, StackElement } from '#source/client/design-system/layout';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

export function TermsDocument(props: TermsDocumentProps): ReactNode {
  return (
    <ReadingSheet>
      <Stack element={StackElement.HEADER} gap={Space.SMALL}>
        <Heading level={HeadingLevel.ONE} size={TextSize.DISPLAY} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
        <Paragraph isExample size={TextSize.TINY} tone={TextTone.SOFT}>
          {props.updated}
        </Paragraph>
      </Stack>
      {props.sections.map((section) => (
        <Stack element={StackElement.SECTION} gap={Space.SMALL} key={section.title}>
          <Heading level={HeadingLevel.TWO} size={TextSize.LARGE}>
            {section.title}
          </Heading>
          <Paragraph
            isExample={section.isExample === true}
            size={TextSize.MEDIUM}
            tone={TextTone.SOFT}
          >
            {section.text}
          </Paragraph>
        </Stack>
      ))}
    </ReadingSheet>
  );
}

type TermsDocumentProps = {
  readonly sections: readonly TermsSection[];
  readonly title: string;
  readonly updated: string;
};

type TermsSection = {
  readonly isExample?: boolean | undefined;
  readonly text: string;
  readonly title: string;
};
