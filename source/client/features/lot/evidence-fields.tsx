import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { FieldRow } from '#source/client/design-system/form-section';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { optionsOf } from '#source/client/features/common/select-options';
import { evidenceLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { EvidenceClass } from '#source/domain/evidence';
import { textLimits, TextKind } from '#source/domain/field-limits';

const evidenceOptions = optionsOf(Object.values(EvidenceClass), evidenceLabel);

export function EvidenceFields(props: EvidenceFieldsProps): ReactNode {
  return (
    <FieldRow>
      <SelectField
        defaultValue={props.evidenceClass}
        label={screenCopy.review.evidence}
        name="evidence"
        options={evidenceOptions}
      />
      <TextField
        defaultValue={props.source}
        label={copy.lot.source}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="source"
      />
    </FieldRow>
  );
}

type EvidenceFieldsProps = { evidenceClass: EvidenceClass; source: string };
