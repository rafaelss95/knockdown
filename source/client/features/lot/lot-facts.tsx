import type { ReactNode } from 'react';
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
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { evidenceFill } from '#source/client/features/common/evidence-fill.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { EvidenceFields } from '#source/client/features/lot/evidence-fields.tsx';
import { LotAnchor } from '#source/client/features/lot/lot-anchor.ts';
import {
  centsToField,
  formatArea,
  formatCalendarDate,
  formatDateTime,
  formatMoney,
  formatPercent,
  parseCents,
} from '#source/client/format.ts';
import { FormError, formText } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { calendarDateOf } from '#source/domain/calendar.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { FieldProblem } from '#source/domain/lot-evidence.ts';
import { LotField } from '#source/domain/lot.ts';

const FLOOR_DIGIT_COUNT = 2;
const elevatorOptions = [
  { label: '-', value: '' },
  { label: copy.answerFor, value: '1' },
  { label: copy.answerAgainst, value: '0' },
] as const;
const saleTypeOptions = [
  { label: '-', value: '' },
  ...Object.values(SaleType).map((saleType) => ({
    label: saleTypeLabel(saleType),
    value: saleType,
  })),
];

export function LotFacts(props: LotFactsProps): ReactNode {
  return (
    <Panel anchorId={LotAnchor.FACTS} look={PanelStyle.PLAIN} title={copy.lotFacts}>
      <List gap={Space.NONE} look={ListLook.FLUSH}>
        {props.view.fields.map((entry) => (
          <FactItem
            key={contentKey(entry)}
            entry={entry}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </List>
    </Panel>
  );
}

function FactItem(props: FactItemProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const evidence: FieldEvidence = props.entry.current?.evidence ?? {
    evidenceClass: EvidenceClass.MISSING,
    source: '',
  };
  const value: LotFieldValue = props.entry.current?.value ?? null;
  const label = lotFieldLabel(props.entry.field);
  return (
    <ListItem>
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () =>
            recordField(props.opportunityId, fieldRequestFrom(props.entry.field, form)),
          )
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={label}
        triggerLabel={label}
        triggerRow={{
          fill: evidenceFill(evidence.evidenceClass),
          note: factNote(props.entry, evidence),
          title: label,
          value: fieldValueText(props.entry.field, value),
        }}
      >
        <FieldInput field={props.entry.field} value={value} />
        <EvidenceFields evidenceClass={evidence.evidenceClass} source="" />
        {props.entry.history.length > 0 ? (
          <Stack gap={Space.SMALL}>
            <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
              {copy.fieldHistory}
            </Text>
            <List>
              {props.entry.history.map((version) => (
                <ListItem key={contentKey(version)}>
                  <Text size={TextSize.SMALL}>
                    {formatDateTime(version.createdAt)} ·{' '}
                    {fieldValueText(props.entry.field, version.value)} ·{' '}
                    {evidenceLabel(version.evidence.evidenceClass)} · {version.evidence.source} ·{' '}
                    {version.authorName}
                  </Text>
                </ListItem>
              ))}
            </List>
          </Stack>
        ) : null}
      </FormDialog>
    </ListItem>
  );
}

function factNote(entry: FieldView, evidence: FieldEvidence): string {
  const parts = [evidenceLabel(evidence.evidenceClass), evidence.source];
  if (entry.current != null) {
    parts.push(
      formatCalendarDate(calendarDateOf(entry.current.createdAt)),
      entry.current.authorName,
    );
  }
  return parts.filter((part) => part.length > 0).join(' · ');
}

function FieldInput(props: FieldInputProps): ReactNode {
  if (props.field === LotField.ELEVATOR) {
    return (
      <SelectField
        defaultValue={elevatorText(props.value)}
        label={copy.value}
        name="value"
        options={elevatorOptions}
      />
    );
  }
  if (isCountField(props.field)) {
    return (
      <NumberField
        defaultValue={typeof props.value === 'number' ? String(props.value) : ''}
        hint={props.field === LotField.FLOOR ? copy.floorHint : undefined}
        label={copy.value}
        maximumLength={props.field === LotField.FLOOR ? FLOOR_DIGIT_COUNT : undefined}
        name="value"
      />
    );
  }
  if (props.field === LotField.SALE_TYPE) {
    return (
      <SelectField
        defaultValue={typeof props.value === 'string' ? props.value : ''}
        label={copy.value}
        name="value"
        options={saleTypeOptions}
      />
    );
  }
  const amount = typeof props.value === 'number' ? centsToField(props.value) : '';
  return props.field === LotField.PRICE || props.field === LotField.APPRAISAL_VALUE ? (
    <MoneyField defaultValue={amount} label={copy.value} name="value" />
  ) : (
    <DecimalField defaultValue={amount} label={copy.value} name="value" />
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
    case LotField.PRICE:
      return formatMoney(value);
    case LotField.BATHROOMS:
      return String(value);
    case LotField.DISCOUNT:
      return formatPercent(value);
    case LotField.ELEVATOR:
      return value > 0 ? copy.answerFor : copy.answerAgainst;
    case LotField.FLOOR:
      return floorText(value);
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA:
      return formatArea(value);
    case LotField.SALE_TYPE:
      return String(value);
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
  value: LotFieldValue;
};

type LotFactsProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
