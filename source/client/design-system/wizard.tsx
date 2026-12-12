import type { ReactNode } from 'react';
import type { FillLevel } from '#source/client/design-system/fill-mark';
import { FillMark } from '#source/client/design-system/fill-mark';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextWeight,
} from '#source/client/design-system/typography';
import {
  WizardList,
  WizardListItem,
  WizardListLook,
  WizardPanel,
  WizardPanelLook,
  WizardPart,
  WizardSlot,
  WizardSpan,
} from '#source/client/design-system/wizard-frame';

export function WizardCard(props: WizardCardProps): ReactNode {
  return (
    <WizardPanel label={props.title} look={WizardPanelLook.CARD}>
      <WizardSlot part={WizardPart.EYEBROW}>
        <Paragraph>{props.eyebrow}</Paragraph>
      </WizardSlot>
      <WizardSlot part={WizardPart.TITLE}>
        <Heading level={HeadingLevel.ONE} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
      </WizardSlot>
      <WizardSlot part={WizardPart.TEXT}>
        <Paragraph>{props.text}</Paragraph>
      </WizardSlot>
      {props.children}
      <WizardSlot part={WizardPart.ACTIONS}>{props.actions}</WizardSlot>
    </WizardPanel>
  );
}

export function WizardAside(props: WizardAsideProps): ReactNode {
  return (
    <WizardPanel label={props.title} look={WizardPanelLook.ASIDE}>
      {props.eyebrow == null ? null : (
        <WizardSlot part={WizardPart.EYEBROW}>
          <Paragraph>{props.eyebrow}</Paragraph>
        </WizardSlot>
      )}
      <WizardSlot part={props.eyebrow == null ? WizardPart.EYEBROW : WizardPart.ASIDE_TITLE}>
        <Heading
          level={HeadingLevel.TWO}
          weight={props.eyebrow == null ? TextWeight.REGULAR : TextWeight.SEMIBOLD}
        >
          {props.title}
        </Heading>
      </WizardSlot>
      {props.children}
    </WizardPanel>
  );
}

export function WizardFootnote(props: WizardTextProps): ReactNode {
  return (
    <WizardSlot part={WizardPart.FOOTNOTE}>
      <Paragraph>{props.children}</Paragraph>
    </WizardSlot>
  );
}

export function WizardSource(props: WizardTextProps): ReactNode {
  return (
    <WizardSlot part={WizardPart.SOURCE}>
      <Paragraph>{props.children}</Paragraph>
    </WizardSlot>
  );
}

export function WizardWhy(props: WizardWhyProps): ReactNode {
  return (
    <WizardSlot part={WizardPart.WHY}>
      <WizardSpan part={WizardPart.WHY_TITLE}>
        <Text>{props.title}</Text>
      </WizardSpan>
      <Text>{props.children}</Text>
    </WizardSlot>
  );
}

export function NoteGrid(props: NoteGridProps): ReactNode {
  return (
    <WizardList look={WizardListLook.NOTES}>
      {props.notes.map((note) => (
        <WizardListItem key={note.tag} look={WizardListLook.NOTES}>
          <WizardSpan part={WizardPart.NOTE_TAG}>
            <Text>{note.tag}</Text>
          </WizardSpan>
          <WizardSpan part={WizardPart.NOTE_TEXT}>
            <Text>{note.text}</Text>
          </WizardSpan>
        </WizardListItem>
      ))}
    </WizardList>
  );
}

export function LegendList(props: LegendListProps): ReactNode {
  return (
    <WizardList look={WizardListLook.LEGEND}>
      {props.entries.map((entry) => (
        <WizardListItem key={entry.name} look={WizardListLook.LEGEND}>
          <FillMark level={entry.fill} />
          <WizardSpan part={WizardPart.LEGEND_NAME}>
            <Text>{entry.name}</Text>
          </WizardSpan>
          <WizardSpan part={WizardPart.LEGEND_NOTE}>
            <Text>{entry.note}</Text>
          </WizardSpan>
        </WizardListItem>
      ))}
    </WizardList>
  );
}

export function NumberedSteps(props: NumberedStepsProps): ReactNode {
  return (
    <WizardList look={WizardListLook.NUMBERED}>
      {props.steps.map((step, index) => (
        <WizardListItem key={step.name} look={WizardListLook.NUMBERED}>
          <WizardSpan part={WizardPart.STEP_NUMBER}>
            <Text>{String(index + props.firstNumber)}</Text>
          </WizardSpan>
          <WizardSpan part={WizardPart.STEP_NAME}>
            <Text>{step.name}</Text>
          </WizardSpan>
          <WizardSpan part={WizardPart.STEP_NOTE}>
            <Text>{step.note}</Text>
          </WizardSpan>
        </WizardListItem>
      ))}
    </WizardList>
  );
}

type WizardCardProps = {
  readonly actions: ReactNode;
  readonly children: ReactNode;
  readonly eyebrow: string;
  readonly text: ReactNode;
  readonly title: string;
};

type WizardAsideProps = {
  readonly children: ReactNode;
  readonly eyebrow?: string | undefined;
  readonly title: string;
};

type WizardTextProps = { readonly children: ReactNode };

type WizardWhyProps = { readonly children: ReactNode; readonly title: string };

type NoteGridProps = { readonly notes: readonly GridNote[] };

type GridNote = { readonly tag: string; readonly text: string };

type LegendListProps = { readonly entries: readonly LegendEntry[] };

type LegendEntry = { readonly fill: FillLevel; readonly name: string; readonly note: string };

type NumberedStepsProps = { readonly firstNumber: number; readonly steps: readonly NumberedStep[] };

type NumberedStep = { readonly name: string; readonly note: string };
