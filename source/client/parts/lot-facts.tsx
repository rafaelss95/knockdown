import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { FieldRequest, LotPageView } from '#source/contract/api.ts';
import type { FieldView } from '#source/domain/lot-evidence.ts';
import type { LotFieldValue } from '#source/domain/lot.ts';
import { recordField } from '#source/client/api/lots.ts';
import {
  copy,
  evidenceLabel,
  floorText,
  lotFieldLabel,
  saleTypeLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import {
  centsToField,
  formatArea,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  formatPercent,
  parseCents,
} from '#source/client/format.ts';
import { FormError, formText, submittedForm } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { calendarDateOf } from '#source/domain/calendar.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { FieldProblem } from '#source/domain/lot-evidence.ts';
import { LotField } from '#source/domain/lot.ts';

export function LotFacts(props: LotFactsProps): ReactNode {
  return (
    <section aria-labelledby="facts-title" className="panel">
      <h2 id="facts-title">{copy.lotFacts}</h2>
      <ul className="stack">
        {props.view.fields.map((entry) => (
          <FactItem
            key={contentKey(entry)}
            entry={entry}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </ul>
    </section>
  );
}

function FactItem(props: FactItemProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const evidence = (): FieldEvidence =>
    props.entry.current?.evidence ?? { evidenceClass: EvidenceClass.MISSING, source: '' };
  const value = (): LotFieldValue => props.entry.current?.value ?? null;
  const prefix = `field-${props.entry.field}`;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      recordField(props.opportunityId, fieldRequestFrom(props.entry.field, form)),
    );
  };
  return (
    <li>
      <details>
        <summary>
          {lotFieldLabel(props.entry.field)}: {fieldValueText(props.entry.field, value())} ·{' '}
          {evidenceLabel(evidence().evidenceClass)}
          {evidence().source.length > 0 ? ` · ${evidence().source}` : ''}
          {props.entry.current ? (
            <>
              {' '}
              <span className="muted">
                · {props.entry.current.authorName},{' '}
                {formatCalendarDate(calendarDateOf(props.entry.current.createdAt))}
              </span>
            </>
          ) : null}
        </summary>
        <form className="form form-inline" key={contentKey(props.entry.current)} onSubmit={submit}>
          <label htmlFor={`${prefix}-value`}>{copy.value}</label>
          <FieldInput field={props.entry.field} id={`${prefix}-value`} value={value()} />
          <label htmlFor={`${prefix}-evidence`}>{copy.evidence}</label>
          <select id={`${prefix}-evidence`} name="evidence">
            {Object.values(EvidenceClass).map((evidenceClass) => (
              <option
                key={evidenceClass}
                selected={evidence().evidenceClass === evidenceClass}
                value={evidenceClass}
              >
                {evidenceLabel(evidenceClass)}
              </option>
            ))}
          </select>
          <label htmlFor={`${prefix}-source`}>{copy.source}</label>
          <input id={`${prefix}-source`} name="source" type="text" />
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
        <h3>{copy.fieldHistory}</h3>
        <ol className="activity">
          {props.entry.history.map((version) => (
            <li key={contentKey(version)}>
              {formatDateTime(version.createdAt)} ·{' '}
              {fieldValueText(props.entry.field, version.value)} ·{' '}
              {evidenceLabel(version.evidence.evidenceClass)} · {version.evidence.source} ·{' '}
              {version.authorName}
            </li>
          ))}
        </ol>
      </details>
    </li>
  );
}

function FieldInput(props: FieldInputProps): ReactNode {
  if (props.field === LotField.ELEVATOR) {
    return (
      <select defaultValue={elevatorText(props.value)} id={props.id} name="value">
        <option value="">-</option>
        <option value="1">{copy.answerFor}</option>
        <option value="0">{copy.answerAgainst}</option>
      </select>
    );
  }
  if (isCountField(props.field)) {
    return (
      <input
        defaultValue={typeof props.value === 'number' ? String(props.value) : ''}
        id={props.id}
        inputMode="numeric"
        name="value"
        type="text"
      />
    );
  }
  if (props.field === LotField.SALE_TYPE) {
    return (
      <select
        defaultValue={typeof props.value === 'string' ? props.value : ''}
        id={props.id}
        name="value"
      >
        <option value="">-</option>
        {Object.values(SaleType).map((saleType) => (
          <option key={saleType} value={saleType}>
            {saleTypeLabel(saleType)}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      defaultValue={typeof props.value === 'number' ? centsToField(props.value) : ''}
      id={props.id}
      inputMode="decimal"
      name="value"
      type="text"
    />
  );
}

function elevatorText(value: LotFieldValue): string {
  if (value === 1) {
    return '1';
  }
  return value === 0 ? '0' : '';
}

function isCountField(field: LotField): boolean {
  return field === LotField.BATHROOMS || field === LotField.FLOOR;
}

function fieldRequestFrom(field: LotField, form: FormData): FieldRequest {
  const evidenceClass = enumValue(Object.values(EvidenceClass), formText(form, 'evidence'));
  if (evidenceClass == null) {
    throw new FormError(['field']);
  }
  return {
    evidence: { evidenceClass, source: formText(form, 'source') },
    field,
    value: fieldValueFrom(field, formText(form, 'value')),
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
    return '-';
  }
  if (typeof value === 'string') {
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

type FieldEvidence = FieldRequest['evidence'];

type FieldInputProps = {
  field: LotField;
  id: string;
  value: LotFieldValue;
};

type LotFactsProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
