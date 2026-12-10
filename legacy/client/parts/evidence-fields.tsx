import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { copy, evidenceLabel } from "#source/client/copy.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";

export function EvidenceFields(props: EvidenceFieldsProps): JSX.Element {
  return (
    <>
      <label for={`${props.prefix}-evidence`}>{copy.evidence}</label>
      <select id={`${props.prefix}-evidence`} name="evidence">
        <For each={Object.values(EvidenceClass)}>
          {(item) => (
            <option selected={props.evidenceClass === item} value={item}>
              {evidenceLabel(item)}
            </option>
          )}
        </For>
      </select>
      <label for={`${props.prefix}-source`}>{copy.source}</label>
      <input defaultValue={props.source} id={`${props.prefix}-source`} name="source" type="text" />
    </>
  );
}

type EvidenceFieldsProps = {
  evidenceClass: EvidenceClass;
  prefix: string;
  source: string;
};
