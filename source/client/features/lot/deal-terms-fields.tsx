import type { ReactNode } from 'react';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { purchaseStructureLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { PurchaseStructure } from '#source/domain/group';

const structureOptions = [
  { label: '-', value: '' },
  ...Object.values(PurchaseStructure).map((structure) => ({
    label: purchaseStructureLabel(structure),
    value: structure,
  })),
];

export function DealTermsFields(props: DealTermsFieldsProps): ReactNode {
  return (
    <>
      <SelectField
        defaultValue={props.purchaseStructure ?? ''}
        label={screenCopy.deal.purchaseStructure}
        name="purchaseStructure"
        options={structureOptions}
      />
      <TextAreaField
        defaultValue={props.exitRule}
        label={screenCopy.deal.exitRule}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="exitRule"
      />
    </>
  );
}

type DealTermsFieldsProps = { exitRule: string; purchaseStructure: PurchaseStructure | null };
