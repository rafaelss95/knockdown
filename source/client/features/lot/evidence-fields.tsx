import type { ReactNode } from 'react';
import type { Evidence } from '#source/domain/evidence';
import { copy } from '#source/client/copy';
import { FieldRow } from '#source/client/design-system/form-section';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { formText } from '#source/client/forms';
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

export function evidenceFrom(form: FormData): Evidence {
  return {
    evidenceClass:
      enumValue(Object.values(EvidenceClass), formText(form, 'evidence')) ?? EvidenceClass.MISSING,
    source: formText(form, 'source'),
  };
}

type EvidenceFieldsProps = { evidenceClass: EvidenceClass; source: string };
