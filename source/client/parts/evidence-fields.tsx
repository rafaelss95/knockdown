import type { ReactNode } from 'react';
import { copy, evidenceLabel } from '#source/client/copy.ts';
import { SelectField, TextField } from '#source/client/parts/fields.tsx';
import { EvidenceClass } from '#source/domain/evidence.ts';

const evidenceOptions = Object.values(EvidenceClass).map((evidenceClass) => ({
  label: evidenceLabel(evidenceClass),
  value: evidenceClass,
}));

export function EvidenceFields(props: EvidenceFieldsProps): ReactNode {
  return (
    <div className="field-row">
      <SelectField
        defaultValue={props.evidenceClass}
        label={copy.evidence}
        name="evidence"
        options={evidenceOptions}
      />
      <TextField defaultValue={props.source} label={copy.source} name="source" />
    </div>
  );
}

type EvidenceFieldsProps = {
  evidenceClass: EvidenceClass;
  source: string;
};
