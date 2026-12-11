import type { ReactNode } from 'react';
import { copy, evidenceLabel } from '#source/client/copy.ts';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { EvidenceClass } from '#source/domain/evidence.ts';

const evidenceOptions = Object.values(EvidenceClass).map((evidenceClass) => ({
  label: evidenceLabel(evidenceClass),
  value: evidenceClass,
}));

export function EvidenceFields(props: EvidenceFieldsProps): ReactNode {
  return (
    <FieldRow>
      <SelectField
        defaultValue={props.evidenceClass}
        label={copy.evidence}
        name="evidence"
        options={evidenceOptions}
      />
      <TextField defaultValue={props.source} label={copy.source} name="source" />
    </FieldRow>
  );
}

type EvidenceFieldsProps = {
  evidenceClass: EvidenceClass;
  source: string;
};
