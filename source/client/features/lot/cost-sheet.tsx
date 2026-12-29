import type { ReactNode } from 'react';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import type { CostLineRequest, LotPageView } from '#source/contract/api';
import type { StoredCostLine } from '#source/contract/shared';
import type { CostLine } from '#source/domain/cost-line';
import { removeCostLine, saveCostLine } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PlusIcon } from '#source/client/design-system/icon';
import { Space } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { evidenceFill } from '#source/client/features/common/evidence-fill';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { EvidenceFields, evidenceFrom } from '#source/client/features/lot/evidence-fields';
import { basisPointsToField, centsToField, formatMoney } from '#source/client/format';
import { formText, optionalBasisPoints, optionalCents } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import {
  costGroupLabel,
  costKindLabel,
  evidenceLabel,
  timingLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';
import { CostGroup, CostLineKind, CostTiming, rateKinds } from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import { textLimits, TextKind } from '#source/domain/field-limits';

const groupOptions = optionsOf(Object.values(CostGroup), costGroupLabel);
const kindOptions = optionsOf(Object.values(CostLineKind), costKindLabel);
const timingOptions = optionsOf(Object.values(CostTiming), timingLabel);
const newCostLine: CostLineDraft = {
  evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: '' },
  group: CostGroup.ACQUISITION,
  isItemized: false,
  kind: CostLineKind.FIXED,
  label: '',
  parameter: '',
  timing: CostTiming.BEFORE_SALE,
};

export function CostSheet(props: CostSheetProps): ReactNode {
  const { analysis, opportunity } = props.view;
  const amountAt = (index: number): number | null =>
    analysis.evaluation.result?.lineAmountsInCents[index] ?? null;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.cost.sheet}>
      <List.Root gap={Space.NONE} look={ListLook.FLUSH}>
        {analysis.scenario.costLines.map((line, index) => (
          <CostLineItem
            amountInCents={amountAt(index)}
            itemizedInCents={analysis.evaluation.result?.itemizedInCents ?? null}
            key={contentKey(line)}
            line={line}
            onView={props.onView}
            opportunityId={opportunity.id}
          />
        ))}
        {analysis.debtLine ? <DebtCostLine line={analysis.debtLine} /> : null}
      </List.Root>
      <CostLineDialog line={null} onView={props.onView} opportunityId={opportunity.id} />
    </Panel>
  );
}

function CostLineItem(props: CostLineItemProps): ReactNode {
  return (
    <List.Item>
      <CostLineDialog
        line={props.line}
        onView={props.onView}
        opportunityId={props.opportunityId}
        row={{
          badge: props.line.isItemized ? screenCopy.cost.partOfAggregate : null,
          fill: evidenceFill(props.line.evidence.evidenceClass),
          note: [
            costGroupLabel(props.line.group),
            costKindLabel(props.line.kind),
            timingLabel(props.line.timing),
            evidenceLabel(props.line.evidence.evidenceClass),
          ].join(' · '),
          title: props.line.label,
          value:
            props.amountInCents == null
              ? screenCopy.verdict.calculationPending
              : formatMoney(props.amountInCents),
        }}
      />
      <AggregateNote
        amountInCents={props.amountInCents}
        itemizedInCents={props.itemizedInCents}
        line={props.line}
      />
    </List.Item>
  );
}

function DebtCostLine(props: DebtCostLineProps): ReactNode {
  return (
    <List.Item>
      <Paragraph size={TextSize.SMALL}>
        <Text weight={TextWeight.SEMIBOLD}>{screenCopy.debt.buyerTitle}</Text>{' '}
        <Text tone={Emphasis.SOFT}>
          {costGroupLabel(props.line.group)} · {evidenceLabel(props.line.evidence.evidenceClass)}
        </Text>{' '}
        <Text isNumeric>{formatMoney(props.line.amountInCents)}</Text>
      </Paragraph>
    </List.Item>
  );
}

function AggregateNote(props: AggregateNoteProps): ReactNode {
  switch (props.line.kind) {
    case CostLineKind.AGGREGATE:
      return (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {screenCopy.cost.aggregateTotal} {formatMoney(props.line.amountInCents)} ·{' '}
          {screenCopy.cost.aggregateItemized} {formatMoney(props.itemizedInCents)} ·{' '}
          {screenCopy.cost.aggregateLeft} {formatMoney(props.amountInCents)}
        </Paragraph>
      );
    case CostLineKind.FIXED:
    case CostLineKind.INCOME_TAX:
    case CostLineKind.MONTHLY:
    case CostLineKind.PERCENTAGE_OF_BID:
    case CostLineKind.PERCENTAGE_OF_SALE:
      return null;
  }
}

function CostLineDialog(props: CostLineDialogProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const { line } = props;
  return (
    <FormDialog
      doneText={screenCopy.cost.lineSaved}
      isSaving={action.isSaving()}
      onSubmit={(form) =>
        action.run(() => saveCostLine(props.opportunityId, line?.id ?? null, costLineFrom(form)))
      }
      problems={action.problems()}
      route={line == null ? DialogName.NEW_COST_LINE : dialogRoute(DialogName.COST_LINE, line.id)}
      secondaryAction={
        line == null ? null : (
          <Button
            disabledReason={action.isSaving() ? copy.action.wait : undefined}
            look={ButtonLook.SECONDARY}
            onClick={() => action.run(() => removeCostLine(props.opportunityId, line.id))}
          >
            {copy.action.remove}
          </Button>
        )
      }
      title={line?.label ?? screenCopy.cost.addLine}
      triggerIcon={PlusIcon}
      triggerLabel={screenCopy.cost.addLine}
      triggerRow={props.row}
    >
      <CostLineFields line={line == null ? newCostLine : costLineDraft(line)} />
    </FormDialog>
  );
}

function costLineFrom(form: FormData): CostLineRequest {
  const kind = enumValue(Object.values(CostLineKind), formText(form, 'kind')) ?? CostLineKind.FIXED;
  const parameter = rateKinds.has(kind)
    ? optionalBasisPoints(form, 'parameter')
    : optionalCents(form, 'parameter');
  return {
    amountInCents: rateKinds.has(kind) ? null : parameter,
    evidence: evidenceFrom(form),
    group: enumValue(Object.values(CostGroup), formText(form, 'group')) ?? CostGroup.ACQUISITION,
    isItemized: formText(form, 'itemized') === 'yes',
    kind,
    label: formText(form, 'label'),
    rateInBasisPoints: rateKinds.has(kind) ? parameter : null,
    timing:
      enumValue(Object.values(CostTiming), formText(form, 'timing')) ?? CostTiming.BEFORE_SALE,
  };
}

function costLineDraft(line: StoredCostLine): CostLineDraft {
  return { ...line, parameter: parameterText(line) };
}

function parameterText(line: StoredCostLine): string {
  return rateKinds.has(line.kind)
    ? basisPointsToField(line.rateInBasisPoints)
    : centsToField(line.amountInCents);
}

function CostLineFields({ line }: CostLineFieldsProps): ReactNode {
  return (
    <>
      <TextField
        defaultValue={line.label}
        isRequired
        label={copy.common.label}
        maximumLength={textLimits[TextKind.LINE].maximumLength}
        name="label"
      />
      <FieldRow>
        <SelectField
          defaultValue={line.group}
          label={screenCopy.cost.group}
          name="group"
          options={groupOptions}
        />
        <SelectField
          defaultValue={line.kind}
          label={screenCopy.scenario.formula}
          name="kind"
          options={kindOptions}
        />
      </FieldRow>
      <FieldRow>
        <DecimalField
          defaultValue={line.parameter}
          label={`${copy.common.amount} / ${copy.common.rate}`}
          name="parameter"
        />
        <SelectField
          defaultValue={line.timing}
          label={screenCopy.cost.timing}
          name="timing"
          options={timingOptions}
        />
      </FieldRow>
      <EvidenceFields evidenceClass={line.evidence.evidenceClass} source={line.evidence.source} />
      <CheckboxField
        isDefaultChecked={line.isItemized}
        label={screenCopy.cost.partOfAggregate}
        name="itemized"
        value="yes"
      />
    </>
  );
}

type AggregateNoteProps = {
  amountInCents: number | null;
  itemizedInCents: number | null;
  line: StoredCostLine;
};

type CostLineDialogProps = {
  line: StoredCostLine | null;
  onView: (view: LotPageView) => void;
  opportunityId: string;
  row?: TriggerRow | undefined;
};

type CostLineDraft = {
  evidence: StoredCostLine['evidence'];
  group: CostGroup;
  isItemized: boolean;
  kind: CostLineKind;
  label: string;
  parameter: string;
  timing: CostTiming;
};

type CostLineFieldsProps = { line: CostLineDraft };

type CostLineItemProps = {
  amountInCents: number | null;
  itemizedInCents: number | null;
  line: StoredCostLine;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type CostSheetProps = { onView: (view: LotPageView) => void; view: LotPageView };

type DebtCostLineProps = { line: CostLine };
