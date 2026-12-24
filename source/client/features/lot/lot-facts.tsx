import type { ReactNode } from 'react';
import type { FieldRequest, LotPageView } from '#source/contract/api';
import type { LotFieldValue } from '#source/domain/lot';
import type { FieldView } from '#source/domain/lot-evidence';
import { recordField } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { evidenceFill } from '#source/client/features/common/evidence-fill';
import { useViewAction } from '#source/client/features/common/view-action';
import { EvidenceFields } from '#source/client/features/lot/evidence-fields';
import { LotAnchor } from '#source/client/features/lot/lot-anchor';
import {
  centsToField,
  formatArea,
  formatCalendarDay,
  formatDateTime,
  formatMoney,
  formatPercent,
  parseCents,
} from '#source/client/format';
import { FormError, formText } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { evidenceLabel, lotFieldLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { floorText } from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';

const FLOOR_DIGIT_COUNT = 2;
const elevatorOptions = [
  { label: '-', value: '' },
  { label: screenCopy.decision.answerFor, value: '1' },
  { label: screenCopy.decision.answerAgainst, value: '0' },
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
    <Panel anchorId={LotAnchor.FACTS} look={PanelLook.PLAIN} title={copy.lot.facts}>
      <List.Root gap={Space.NONE} look={ListLook.FLUSH}>
        {props.view.analysis.fields.map((entry) => (
          <FactItem
            entry={entry}
            key={contentKey(entry)}
            onView={props.onView}
            opportunityId={props.view.opportunity.id}
          />
        ))}
      </List.Root>
    </Panel>
  );
}

function FactItem(props: FactItemProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const evidence: FieldEvidence = props.entry.current?.evidence ?? {
    evidenceClass: EvidenceClass.MISSING,
    source: '',
  };
  const value: LotFieldValue = props.entry.current?.value ?? null;
  const label = lotFieldLabel(props.entry.field);
  return (
    <List.Item>
      <FormDialog
        doneText={copy.common.factSaved}
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () =>
            recordField(props.opportunityId, fieldRequestFrom(props.entry.field, form)),
          )
        }
        problems={action.problems()}
        route={dialogRoute('field', props.entry.field)}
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
            <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
              {copy.common.fieldHistory}
            </Text>
            <List.Root>
              {props.entry.history.map((version) => (
                <List.Item key={contentKey(version)}>
                  <Text size={TextSize.SMALL}>
                    {formatDateTime(version.createdAt)} ·{' '}
                    {fieldValueText(props.entry.field, version.value)} ·{' '}
                    {evidenceLabel(version.evidence.evidenceClass)} · {version.evidence.source} ·{' '}
                    {version.authorName}
                  </Text>
                </List.Item>
              ))}
            </List.Root>
          </Stack>
        ) : null}
      </FormDialog>
    </List.Item>
  );
}

function factNote(entry: FieldView, evidence: FieldEvidence): string {
  const parts = [evidenceLabel(evidence.evidenceClass), evidence.source];
  if (entry.current != null) {
    parts.push(formatCalendarDay(entry.current.createdAt), entry.current.authorName);
  }
  return parts.filter((part) => part.length > 0).join(' · ');
}

function FieldInput(props: FieldInputProps): ReactNode {
  const amount = typeof props.value === 'number' ? centsToField(props.value) : '';
  const count = typeof props.value === 'number' ? String(props.value) : '';
  switch (props.field) {
    case LotField.APPRAISAL_VALUE:
    case LotField.PRICE:
      return <MoneyField defaultValue={amount} label={copy.common.value} name="value" />;
    case LotField.BATHROOMS:
      return <NumberField defaultValue={count} label={copy.common.value} name="value" />;
    case LotField.DISCOUNT:
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA:
      return <DecimalField defaultValue={amount} label={copy.common.value} name="value" />;
    case LotField.ELEVATOR:
      return (
        <SelectField
          defaultValue={elevatorText(props.value)}
          label={copy.common.value}
          name="value"
          options={elevatorOptions}
        />
      );
    case LotField.FLOOR:
      return (
        <NumberField
          defaultValue={count}
          hint={screenCopy.property.floorHint}
          label={copy.common.value}
          maximumLength={FLOOR_DIGIT_COUNT}
          name="value"
        />
      );
    case LotField.SALE_TYPE:
      return (
        <SelectField
          defaultValue={typeof props.value === 'string' ? props.value : ''}
          label={copy.common.value}
          name="value"
          options={saleTypeOptions}
        />
      );
  }
}

function elevatorText(value: LotFieldValue): string {
  if (value === 1) {
    return '1';
  }
  return value === 0 ? '0' : '';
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
  switch (field) {
    case LotField.APPRAISAL_VALUE:
    case LotField.DISCOUNT:
    case LotField.PRICE:
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA:
      return parseCents(text);
    case LotField.BATHROOMS:
    case LotField.ELEVATOR:
    case LotField.FLOOR:
      return /^\d+$/u.test(text) ? Number(text) : null;
    case LotField.SALE_TYPE:
      return enumValue(Object.values(SaleType), text);
  }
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
      return value > 0 ? screenCopy.decision.answerFor : screenCopy.decision.answerAgainst;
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

type FieldInputProps = { field: LotField; value: LotFieldValue };

type LotFactsProps = { onView: (view: LotPageView) => void; view: LotPageView };
