import type { ReactNode } from 'react';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function Accordion(props: AccordionProps): ReactNode {
  return (
    <BaseAccordion.Root className="accordion" multiple>
      {props.entries.map((entry) => (
        <BaseAccordion.Item className="accordion-item" key={entry.value} value={entry.value}>
          <BaseAccordion.Header className="accordion-header">
            <BaseAccordion.Trigger className="accordion-trigger">
              <Icon kind={IconKind.CHEVRON_RIGHT} />
              {entry.label}
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="accordion-panel">
            <Box look={BoxLook.ACCORDION_BODY}>{entry.content}</Box>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}

type AccordionProps = {
  entries: readonly AccordionEntry[];
};

type AccordionEntry = {
  content: ReactNode;
  label: string;
  value: string;
};
