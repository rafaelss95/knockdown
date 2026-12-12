import type { ReactNode } from 'react';
import type { BreadcrumbTrail } from '#source/client/design-system/breadcrumb';
import { Breadcrumb } from '#source/client/design-system/breadcrumb';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/document-sheet.css';

export function DocumentSheet(props: DocumentSheetProps): ReactNode {
  return <article className="document-sheet">{props.children}</article>;
}

export function ReadingSheet(props: DocumentSheetProps): ReactNode {
  return <article className="terms">{props.children}</article>;
}

export function DocumentHeader(props: DocumentHeaderProps): ReactNode {
  return (
    <header className="document-header">
      <div className="document-heading">
        <Breadcrumb label={props.title} trail={props.breadcrumb} />
        <Heading level={HeadingLevel.ONE} size={TextSize.TITLE} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {props.subtitle}
        </Paragraph>
      </div>
      <div className="document-meta">{props.meta}</div>
    </header>
  );
}

export function PrintSection(props: PrintSectionProps): ReactNode {
  return (
    <div className="print-part" data-print={props.isHidden ? 'hidden' : undefined}>
      {props.children}
    </div>
  );
}

type DocumentSheetProps = {
  children: ReactNode;
};

type DocumentHeaderProps = {
  breadcrumb: BreadcrumbTrail;
  meta: ReactNode;
  subtitle: string;
  title: string;
};

type PrintSectionProps = {
  children: ReactNode;
  isHidden: boolean;
};
