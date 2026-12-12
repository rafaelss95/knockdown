import type { ReactNode } from 'react';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronRightIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/accordion.css';

export function Accordion(props: AccordionProps): ReactNode {
  return (
    <BaseAccordion.Root className="accordion" multiple>
      {props.entries.map((entry) => (
        <BaseAccordion.Item className="accordion-item" key={entry.value} value={entry.value}>
          <BaseAccordion.Header className="accordion-header">
            <BaseAccordion.Trigger className="accordion-trigger">
              <ChevronRightIcon />
              {entry.label}
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="accordion-panel">
            <div className="accordion-body">{entry.content}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}

type AccordionProps = { readonly entries: readonly AccordionEntry[] };

type AccordionEntry = {
  readonly content: ReactNode;
  readonly label: string;
  readonly value: string;
};
