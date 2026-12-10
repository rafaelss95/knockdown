import type { ReactNode } from 'react';
import { copy, evidenceLabel } from '#source/client/copy.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function EvidenceFields(props: EvidenceFieldsProps): ReactNode {
  return (
    <>
      <label htmlFor={`${props.prefix}-evidence`}>{copy.evidence}</label>
      <select defaultValue={props.evidenceClass} id={`${props.prefix}-evidence`} name="evidence">
        {Object.values(EvidenceClass).map((item) => (
          <option key={item} value={item}>
            {evidenceLabel(item)}
          </option>
        ))}
      </select>
      <label htmlFor={`${props.prefix}-source`}>{copy.source}</label>
      <input defaultValue={props.source} id={`${props.prefix}-source`} name="source" type="text" />
    </>
  );
}

type EvidenceFieldsProps = {
  evidenceClass: EvidenceClass;
  prefix: string;
  source: string;
};
