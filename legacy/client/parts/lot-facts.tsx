import type { JSX } from "@solidjs/web";
import { For, Match, Show, Switch } from "solid-js";
import type { FieldRequest, LotPageView } from "#source/contract/api.ts";
import type { FieldView } from "#source/domain/lot-evidence.ts";
import type { LotFieldValue } from "#source/domain/lot.ts";
import { recordField } from "#source/client/api/lots.ts";
import {
  copy,
  evidenceLabel,
  floorText,
  lotFieldLabel,
  saleTypeLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import {
  centsToField,
  formatArea,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  formatPercent,
  parseCents,
} from "#source/client/format.ts";
import { FormError, formText, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { calendarDateOf } from "#source/domain/calendar.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { FieldProblem } from "#source/domain/lot-evidence.ts";
import { LotField } from "#source/domain/lot.ts";

export function LotFacts(props: LotFactsProps): JSX.Element {
  return (
    <section aria-labelledby="facts-title" class="panel">
      <h2 id="facts-title">{copy.lotFacts}</h2>
      <ul class="stack">
        <For each={props.view.fields}>
          {(entry) => (
            <FactItem
              entry={entry}
              onView={props.onView}
              opportunityId={props.view.opportunity.id}
            />
          )}
        </For>
      </ul>
    </section>
  );
}

function FactItem(props: FactItemProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const evidence = (): FieldEvidence =>
    props.entry.current?.evidence ?? { evidenceClass: EvidenceClass.MISSING, source: "" };
  const value = (): LotFieldValue => props.entry.current?.value ?? null;
  const prefix = (): string => `field-${props.entry.field}`;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      recordField(props.opportunityId, fieldRequestFrom(props.entry.field, form)),
    );
  };
  return (
    <li>
      <details>
        <summary>
          {lotFieldLabel(props.entry.field)}: {fieldValueText(props.entry.field, value())} ·{" "}
          {evidenceLabel(evidence().evidenceClass)}
          {evidence().source.length > 0 ? ` · ${evidence().source}` : ""}
          <Show when={props.entry.current}>
            {(current) => (
              <>
                {" "}
                <span class="muted">
                  · {current().authorName},{" "}
                  {formatCalendarDate(calendarDateOf(current().createdAt))}
                </span>
              </>
            )}
          </Show>
        </summary>
        <form class="form form-inline" onSubmit={submit}>
          <label for={`${prefix()}-value`}>{copy.value}</label>
          <FieldInput field={props.entry.field} id={`${prefix()}-value`} value={value()} />
          <label for={`${prefix()}-evidence`}>{copy.evidence}</label>
          <select id={`${prefix()}-evidence`} name="evidence">
            <For each={Object.values(EvidenceClass)}>
              {(evidenceClass) => (
                <option selected={evidence().evidenceClass === evidenceClass} value={evidenceClass}>
                  {evidenceLabel(evidenceClass)}
                </option>
              )}
            </For>
          </select>
          <label for={`${prefix()}-source`}>{copy.source}</label>
          <input id={`${prefix()}-source`} name="source" type="text" />
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
        <h3>{copy.fieldHistory}</h3>
        <ol class="activity">
          <For each={props.entry.history}>
            {(version) => (
              <li>
                {formatDateTime(version.createdAt)} ·{" "}
                {fieldValueText(props.entry.field, version.value)} ·{" "}
                {evidenceLabel(version.evidence.evidenceClass)} · {version.evidence.source} ·{" "}
                {version.authorName}
              </li>
            )}
          </For>
        </ol>
      </details>
    </li>
  );
}

function FieldInput(props: FieldInputProps): JSX.Element {
  return (
    <Switch
      fallback={
        <input
          defaultValue={typeof props.value === "number" ? centsToField(props.value) : ""}
          id={props.id}
          inputmode="decimal"
          name="value"
          type="text"
        />
      }
    >
      <Match when={props.field === LotField.ELEVATOR}>
        <select id={props.id} name="value">
          <option value="">-</option>
          <option selected={props.value === 1} value="1">
            {copy.answerFor}
          </option>
          <option selected={props.value === 0} value="0">
            {copy.answerAgainst}
          </option>
        </select>
      </Match>
      <Match when={isCountField(props.field)}>
        <input
          defaultValue={typeof props.value === "number" ? String(props.value) : ""}
          id={props.id}
          inputmode="numeric"
          name="value"
          type="text"
        />
      </Match>
      <Match when={props.field === LotField.SALE_TYPE}>
        <SaleTypeSelect id={props.id} value={props.value} />
      </Match>
    </Switch>
  );
}

function SaleTypeSelect(props: SaleTypeSelectProps): JSX.Element {
  return (
    <>
      <select id={props.id} name="value">
        <option value="">-</option>
        <For each={Object.values(SaleType)}>
          {(saleType) => (
            <option selected={props.value === saleType} value={saleType}>
              {saleTypeLabel(saleType)}
            </option>
          )}
        </For>
      </select>
    </>
  );
}

function isCountField(field: LotField): boolean {
  return field === LotField.BATHROOMS || field === LotField.FLOOR;
}

function fieldRequestFrom(field: LotField, form: FormData): FieldRequest {
  const evidenceClass = enumValue(Object.values(EvidenceClass), formText(form, "evidence"));
  if (evidenceClass == null) {
    throw new FormError(["field"]);
  }
  return {
    evidence: { evidenceClass, source: formText(form, "source") },
    field,
    value: fieldValueFrom(field, formText(form, "value")),
  };
}

function fieldValueFrom(field: LotField, text: string): LotFieldValue {
  if (text.length === 0) {
    return null;
  }
  const value = parsedFieldValue(field, text);
  if (value == null) {
    throw new FormError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

function parsedFieldValue(field: LotField, text: string): LotFieldValue {
  if (field === LotField.SALE_TYPE) {
    return enumValue(Object.values(SaleType), text);
  }
  if (field === LotField.ELEVATOR || isCountField(field)) {
    return /^\d+$/u.test(text) ? Number(text) : null;
  }
  return parseCents(text);
}

export function fieldValueText(field: LotField, value: LotFieldValue): string {
  if (value == null) {
    return "-";
  }
  if (typeof value === "string") {
    return saleTypeLabel(value);
  }
  switch (field) {
    case LotField.APPRAISAL_VALUE:
    case LotField.PRICE: {
      return formatMoney(value);
    }
    case LotField.BATHROOMS: {
      return String(value);
    }
    case LotField.DISCOUNT: {
      return formatPercent(value);
    }
    case LotField.ELEVATOR: {
      return value > 0 ? copy.answerFor : copy.answerAgainst;
    }
    case LotField.FLOOR: {
      return floorText(value);
    }
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA: {
      return formatArea(value);
    }
    case LotField.SALE_TYPE: {
      return String(value);
    }
  }
}

type FactItemProps = {
  entry: FieldView;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type FieldEvidence = FieldRequest["evidence"];

type SaleTypeSelectProps = {
  id: string;
  value: LotFieldValue;
};

type FieldInputProps = {
  field: LotField;
  id: string;
  value: LotFieldValue;
};

type LotFactsProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
