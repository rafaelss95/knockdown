import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { CostLineRequest, LotPageView } from '#source/contract/api.ts';
import type { LotAnalysis, StoredCostLine } from '#source/contract/shared.ts';
import type { CostLine } from '#source/domain/cost-line.ts';
import { removeCostLine, saveCostLine } from '#source/client/api/lots.ts';
import {
  copy,
  costGroupLabel,
  costKindLabel,
  evidenceLabel,
  timingLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { basisPointsToField, centsToField, formatMoney } from '#source/client/format.ts';
import {
  clearTypedFields,
  formText,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { EvidenceFields } from '#source/client/parts/evidence-fields.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { CostGroup, CostLineKind, CostTiming, isRateKind } from '#source/domain/cost-line.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';

export function CostSheet(props: CostSheetProps): ReactNode {
  const amountAt = (index: number): number | null =>
    props.analysis.evaluation.result?.lineAmountsInCents[index] ?? null;
  return (
    <section aria-labelledby="costs-title" className="panel">
      <h2 id="costs-title">{copy.costSheet}</h2>
      <ul className="stack">
        {props.analysis.scenario.costLines.map((line, index) => (
          <CostLineItem
            key={contentKey(line)}
            amountInCents={amountAt(index)}
            itemizedInCents={props.analysis.evaluation.result?.itemizedInCents ?? null}
            line={line}
            onView={props.onView}
            opportunityId={props.opportunityId}
          />
        ))}
        {props.analysis.debtLine ? <DebtCostLine line={props.analysis.debtLine} /> : null}
      </ul>
      <details>
        <summary>{copy.addCostLine}</summary>
        <CostLineForm line={null} onView={props.onView} opportunityId={props.opportunityId} />
      </details>
    </section>
  );
}

function CostLineItem(props: CostLineItemProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  return (
    <li className="cost-line" data-evidence={props.line.evidence.evidenceClass}>
      <p>
        <strong>{props.line.label}</strong>{' '}
        {props.line.isItemized ? (
          <>
            <span className="badge">{copy.partOfAggregate}</span>{' '}
          </>
        ) : null}
        <span className="muted">
          {costGroupLabel(props.line.group)} · {costKindLabel(props.line.kind)} ·{' '}
          {timingLabel(props.line.timing)} · {evidenceLabel(props.line.evidence.evidenceClass)}
        </span>{' '}
        <span className="number">
          {props.amountInCents == null ? copy.calculationPending : formatMoney(props.amountInCents)}
        </span>
      </p>
      {props.line.kind === CostLineKind.AGGREGATE ? (
        <p className="muted">
          {copy.aggregateTotal} {formatMoney(props.line.amountInCents)} · {copy.aggregateItemized}{' '}
          {formatMoney(props.itemizedInCents)} · {copy.aggregateLeft}{' '}
          {formatMoney(props.amountInCents)}
        </p>
      ) : null}
      <details>
        <summary>{copy.editCostLine}</summary>
        <CostLineForm line={props.line} onView={props.onView} opportunityId={props.opportunityId} />
        <ProblemList problems={action.problems()} />
        <button
          className="button button-quiet"
          disabled={action.isSaving()}
          onClick={() => action.run(async () => removeCostLine(props.opportunityId, props.line.id))}
          type="button"
        >
          {copy.remove}
        </button>
      </details>
    </li>
  );
}

function DebtCostLine(props: DebtCostLineProps): ReactNode {
  return (
    <li className="cost-line" data-evidence={props.line.evidence.evidenceClass}>
      <p>
        <strong>{copy.buyerDebts}</strong>{' '}
        <span className="muted">
          {costGroupLabel(props.line.group)} · {evidenceLabel(props.line.evidence.evidenceClass)}
        </span>{' '}
        <span className="number">{formatMoney(props.line.amountInCents)}</span>
      </p>
    </li>
  );
}

function CostLineForm(props: CostLineFormProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const prefix: string = props.line?.id ?? 'new';
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = event.currentTarget;
    const isSaved = await action.run(async () =>
      saveCostLine(props.opportunityId, props.line?.id ?? null, costLineFrom(submittedForm(event))),
    );
    if (isSaved && props.line == null && form instanceof HTMLFormElement) {
      clearTypedFields(form);
    }
  };
  return (
    <form className="form form-inline" key={contentKey(props.line)} onSubmit={submit}>
      <label htmlFor={`${prefix}-label`}>{copy.label}</label>
      <input
        defaultValue={props.line?.label ?? ''}
        id={`${prefix}-label`}
        name="label"
        required
        type="text"
      />
      <label htmlFor={`${prefix}-group`}>{copy.costGroup}</label>
      <select defaultValue={props.line?.group} id={`${prefix}-group`} name="group">
        {Object.values(CostGroup).map((group) => (
          <option key={group} value={group}>
            {costGroupLabel(group)}
          </option>
        ))}
      </select>
      <label htmlFor={`${prefix}-kind`}>{copy.formula}</label>
      <select defaultValue={props.line?.kind} id={`${prefix}-kind`} name="kind">
        {Object.values(CostLineKind).map((kind) => (
          <option key={kind} value={kind}>
            {costKindLabel(kind)}
          </option>
        ))}
      </select>
      <label htmlFor={`${prefix}-parameter`}>
        {copy.amount} / {copy.rate}
      </label>
      <input
        defaultValue={props.line == null ? '' : parameterText(props.line)}
        id={`${prefix}-parameter`}
        inputMode="decimal"
        name="parameter"
        type="text"
      />
      <label htmlFor={`${prefix}-timing`}>{copy.timing}</label>
      <select defaultValue={props.line?.timing} id={`${prefix}-timing`} name="timing">
        {Object.values(CostTiming).map((timing) => (
          <option key={timing} value={timing}>
            {timingLabel(timing)}
          </option>
        ))}
      </select>
      <EvidenceFields
        evidenceClass={props.line?.evidence.evidenceClass ?? EvidenceClass.HYPOTHESIS}
        prefix={prefix}
        source={props.line?.evidence.source ?? ''}
      />
      <label className="check">
        <input
          defaultChecked={props.line?.isItemized === true}
          name="itemized"
          type="checkbox"
          value="yes"
        />
        {copy.partOfAggregate}
      </label>
      <ProblemList problems={action.problems()} />
      <button className="button" disabled={action.isSaving()} type="submit">
        {copy.save}
      </button>
    </form>
  );
}

function costLineFrom(form: FormData): CostLineRequest {
  const kind = enumValue(Object.values(CostLineKind), formText(form, 'kind')) ?? CostLineKind.FIXED;
  const parameter = isRateKind(kind)
    ? optionalBasisPoints(form, 'parameter')
    : optionalCents(form, 'parameter');
  return {
    amountInCents: isRateKind(kind) ? null : parameter,
    evidence: {
      evidenceClass:
        enumValue(Object.values(EvidenceClass), formText(form, 'evidence')) ??
        EvidenceClass.HYPOTHESIS,
      source: formText(form, 'source'),
    },
    group: enumValue(Object.values(CostGroup), formText(form, 'group')) ?? CostGroup.ACQUISITION,
    isItemized: formText(form, 'itemized') === 'yes',
    kind,
    label: formText(form, 'label'),
    rateInBasisPoints: isRateKind(kind) ? parameter : null,
    timing:
      enumValue(Object.values(CostTiming), formText(form, 'timing')) ?? CostTiming.BEFORE_SALE,
  };
}

function parameterText(line: StoredCostLine): string {
  return isRateKind(line.kind)
    ? basisPointsToField(line.rateInBasisPoints)
    : centsToField(line.amountInCents);
}

type CostLineFormProps = {
  line: StoredCostLine | null;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type CostLineItemProps = {
  amountInCents: number | null;
  itemizedInCents: number | null;
  line: StoredCostLine;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type CostSheetProps = {
  analysis: LotAnalysis;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type DebtCostLineProps = {
  line: CostLine;
};
