import type { ComponentType, ReactNode } from 'react';
import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { FieldRequest, LotPageView } from '#source/contract/api';
import type { LotFieldValue } from '#source/domain/lot';
import type { FieldView } from '#source/domain/lot-evidence';
import { recordField } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';
import { windowRoute } from '#source/client/design-system/window-route';
import { enumValue } from '#source/client/enums';
import { evidenceFill } from '#source/client/features/common/evidence-fill';
import { saleTypeOptions } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { EvidenceFields, evidenceFrom } from '#source/client/features/lot/evidence-fields';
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
import { WindowName } from '#source/contract/app-addresses';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { FLOOR_DIGIT_COUNT, LotField } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';

const elevatorOptions = [
  { label: '-', value: '' },
  { label: screenCopy.decision.answerFor, value: '1' },
  { label: screenCopy.decision.answerAgainst, value: '0' },
] as const;
const saleTypeFieldOptions = [{ label: '-', value: '' }, ...saleTypeOptions];
const WHOLE_NUMBER = /^\d+$/u;
const fieldControls: Readonly<Record<LotField, ComponentType<FieldControlProps>>> = {
  [LotField.APPRAISAL_VALUE]: AmountInput,
  [LotField.BATHROOMS]: CountInput,
  [LotField.DISCOUNT]: DecimalInput,
  [LotField.ELEVATOR]: ElevatorInput,
  [LotField.FLOOR]: FloorInput,
  [LotField.PRICE]: AmountInput,
  [LotField.PRIVATE_AREA]: DecimalInput,
  [LotField.SALE_TYPE]: SaleTypeInput,
  [LotField.TOTAL_AREA]: DecimalInput,
};
const fieldParsers: Readonly<Record<LotField, (text: string) => LotFieldValue>> = {
  [LotField.APPRAISAL_VALUE]: parseCents,
  [LotField.BATHROOMS]: parsedCount,
  [LotField.DISCOUNT]: parseCents,
  [LotField.ELEVATOR]: parsedCount,
  [LotField.FLOOR]: parsedCount,
  [LotField.PRICE]: parseCents,
  [LotField.PRIVATE_AREA]: parseCents,
  [LotField.SALE_TYPE]: parsedSaleType,
  [LotField.TOTAL_AREA]: parseCents,
};
const fieldTexts: Readonly<Record<LotField, (value: number) => string>> = {
  [LotField.APPRAISAL_VALUE]: formatMoney,
  [LotField.BATHROOMS]: String,
  [LotField.DISCOUNT]: formatPercent,
  [LotField.ELEVATOR]: hasElevatorText,
  [LotField.FLOOR]: floorText,
  [LotField.PRICE]: formatMoney,
  [LotField.PRIVATE_AREA]: formatArea,
  [LotField.SALE_TYPE]: String,
  [LotField.TOTAL_AREA]: formatArea,
};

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

function factNote(entry: FieldView, evidence: FieldEvidence): string {
  const parts = [evidenceLabel(evidence.evidenceClass), evidence.source];
  if (entry.current != null) {
    parts.push(formatCalendarDay(entry.current.createdAt), entry.current.authorName);
  }
  return parts.filter((part) => part.length > 0).join(' · ');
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
        onSubmit={(form) =>
          action.run(() =>
            recordField(props.opportunityId, fieldRequestFrom(props.entry.field, form)),
          )
        }
        problems={action.problems()}
        route={windowRoute(WindowName.FIELD, props.entry.field)}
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
        {props.entry.history.length > 0 ? <FactHistory entry={props.entry} /> : null}
      </FormDialog>
    </List.Item>
  );
}

function FieldInput({ field, value }: FieldInputProps): ReactNode {
  const FieldControl = fieldControls[field];
  return <FieldControl value={value} />;
}

function AmountInput({ value }: FieldControlProps): ReactNode {
  return <MoneyField defaultValue={amountText(value)} label={copy.common.value} name="value" />;
}

function CountInput({ value }: FieldControlProps): ReactNode {
  return <NumberField defaultValue={numberText(value)} label={copy.common.value} name="value" />;
}

function DecimalInput({ value }: FieldControlProps): ReactNode {
  return <DecimalField defaultValue={amountText(value)} label={copy.common.value} name="value" />;
}

function ElevatorInput({ value }: FieldControlProps): ReactNode {
  return (
    <SelectField
      defaultValue={elevatorText(value)}
      label={copy.common.value}
      name="value"
      options={elevatorOptions}
    />
  );
}

function FloorInput({ value }: FieldControlProps): ReactNode {
  return (
    <NumberField
      defaultValue={numberText(value)}
      hint={screenCopy.property.floorHint}
      label={copy.common.value}
      maximumLength={FLOOR_DIGIT_COUNT}
      name="value"
    />
  );
}

function SaleTypeInput({ value }: FieldControlProps): ReactNode {
  return (
    <SelectField
      defaultValue={typeof value === 'string' ? value : ''}
      label={copy.common.value}
      name="value"
      options={saleTypeFieldOptions}
    />
  );
}

function amountText(value: LotFieldValue): string {
  return typeof value === 'number' ? centsToField(value) : '';
}

function numberText(value: LotFieldValue): string {
  return typeof value === 'number' ? String(value) : '';
}

function elevatorText(value: LotFieldValue): string {
  if (value === 1) {
    return '1';
  }
  return value === 0 ? '0' : '';
}

function fieldRequestFrom(field: LotField, form: FormData): FieldRequest {
  return {
    evidence: evidenceFrom(form),
    field,
    value: fieldValueFrom(field, formText(form, 'value')),
  };
}

function fieldValueFrom(field: LotField, text: string): LotFieldValue {
  if (text.length === 0) {
    return null;
  }
  const value = fieldParsers[field](text);
  if (value == null) {
    throw new FormError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

function parsedCount(text: string): number | null {
  return WHOLE_NUMBER.test(text) ? numberOrNull(text) : null;
}

function parsedSaleType(text: string): SaleType | null {
  return enumValue(Object.values(SaleType), text);
}

export function fieldValueText(field: LotField, value: LotFieldValue): string {
  if (value == null) {
    return '-';
  }
  if (typeof value === 'string') {
    return saleTypeLabel(value);
  }
  return fieldTexts[field](value);
}

function hasElevatorText(value: number): string {
  return value > 0 ? screenCopy.decision.answerFor : screenCopy.decision.answerAgainst;
}

function FactHistory({ entry }: FactHistoryProps): ReactNode {
  return (
    <Stack gap={Space.SMALL}>
      <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
        {copy.common.fieldHistory}
      </Text>
      <List.Root>
        {entry.history.map((version) => (
          <List.Item key={contentKey(version)}>
            <Text size={TextSize.SMALL}>
              {formatDateTime(version.createdAt)} · {fieldValueText(entry.field, version.value)} ·{' '}
              {evidenceLabel(version.evidence.evidenceClass)} · {version.evidence.source} ·{' '}
              {version.authorName}
            </Text>
          </List.Item>
        ))}
      </List.Root>
    </Stack>
  );
}

type FactHistoryProps = { entry: FieldView };

type FactItemProps = {
  entry: FieldView;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type FieldControlProps = { value: LotFieldValue };

type FieldEvidence = FieldRequest['evidence'];

type FieldInputProps = { field: LotField; value: LotFieldValue };

type LotFactsProps = { onView: (view: LotPageView) => void; view: LotPageView };
