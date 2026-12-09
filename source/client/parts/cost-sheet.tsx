import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { CostLineRequest, LotPageView } from "#source/contract/api.ts";
import type { LotAnalysis, StoredCostLine } from "#source/contract/shared.ts";
import type { CostLine } from "#source/domain/cost-line.ts";
import { removeCostLine, saveCostLine } from "#source/client/api/lots.ts";
import {
  copy,
  costGroupLabel,
  costKindLabel,
  evidenceLabel,
  timingLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { basisPointsToField, centsToField, formatMoney } from "#source/client/format.ts";
import {
  formText,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from "#source/client/forms.ts";
import { EvidenceFields } from "#source/client/parts/evidence-fields.tsx";
import { createLotAction } from "#source/client/parts/lot-action.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { CostGroup, CostLineKind, CostTiming, isRateKind } from "#source/domain/cost-line.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";

export function CostSheet(props: CostSheetProps): JSX.Element {
  const amountAt = (index: number): number | null =>
    props.analysis.evaluation.result?.lineAmountsInCents[index] ?? null;
  return (
    <section aria-labelledby="costs-title" class="panel">
      <h2 id="costs-title">{copy.costSheet}</h2>
      <ul class="stack">
        <For each={props.analysis.scenario.costLines}>
          {(line, index) => (
            <CostLineItem
              amountInCents={amountAt(index())}
              itemizedInCents={props.analysis.evaluation.result?.itemizedInCents ?? null}
              line={line}
              onView={props.onView}
              opportunityId={props.opportunityId}
            />
          )}
        </For>
        <Show when={props.analysis.debtLine}>{(line) => <DebtCostLine line={line()} />}</Show>
      </ul>
      <details>
        <summary>{copy.addCostLine}</summary>
        <CostLineForm line={null} onView={props.onView} opportunityId={props.opportunityId} />
      </details>
    </section>
  );
}

function CostLineItem(props: CostLineItemProps): JSX.Element {
  const action = createLotAction((view) => props.onView(view));
  return (
    <li class="cost-line" data-evidence={props.line.evidence.evidenceClass}>
      <p>
        <strong>{props.line.label}</strong>{" "}
        <Show when={props.line.isItemized}>
          <span class="badge">{copy.partOfAggregate}</span>{" "}
        </Show>
        <span class="muted">
          {costGroupLabel(props.line.group)} · {costKindLabel(props.line.kind)} ·{" "}
          {timingLabel(props.line.timing)} · {evidenceLabel(props.line.evidence.evidenceClass)}
        </span>{" "}
        <span class="number">
          {props.amountInCents == null ? copy.calculationPending : formatMoney(props.amountInCents)}
        </span>
      </p>
      <Show when={props.line.kind === CostLineKind.AGGREGATE}>
        <p class="muted">
          {copy.aggregateTotal} {formatMoney(props.line.amountInCents)} · {copy.aggregateItemized}{" "}
          {formatMoney(props.itemizedInCents)} · {copy.aggregateLeft}{" "}
          {formatMoney(props.amountInCents)}
        </p>
      </Show>
      <details>
        <summary>{copy.editCostLine}</summary>
        <CostLineForm line={props.line} onView={props.onView} opportunityId={props.opportunityId} />
        <ProblemList problems={action.problems()} />
        <button
          class="button button-quiet"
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

function DebtCostLine(props: DebtCostLineProps): JSX.Element {
  return (
    <li class="cost-line" data-evidence={props.line.evidence.evidenceClass}>
      <p>
        <strong>{copy.buyerDebts}</strong>{" "}
        <span class="muted">
          {costGroupLabel(props.line.group)} · {evidenceLabel(props.line.evidence.evidenceClass)}
        </span>{" "}
        <span class="number">{formatMoney(props.line.amountInCents)}</span>
      </p>
    </li>
  );
}

function CostLineForm(props: CostLineFormProps): JSX.Element {
  const action = createLotAction((view) => props.onView(view));
  const prefix = (): string => props.line?.id ?? "new";
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = event.currentTarget;
    const isSaved = await action.run(async () =>
      saveCostLine(props.opportunityId, props.line?.id ?? null, costLineFrom(submittedForm(event))),
    );
    if (isSaved && props.line == null && form instanceof HTMLFormElement) {
      clearTypedFields(form);
    }
  };
  return (
    <form class="form form-inline" onSubmit={submit}>
      <label for={`${prefix()}-label`}>{copy.label}</label>
      <input
        defaultValue={props.line?.label ?? ""}
        id={`${prefix()}-label`}
        name="label"
        required
        type="text"
      />
      <label for={`${prefix()}-group`}>{copy.costGroup}</label>
      <select id={`${prefix()}-group`} name="group">
        <For each={Object.values(CostGroup)}>
          {(group) => (
            <option selected={props.line?.group === group} value={group}>
              {costGroupLabel(group)}
            </option>
          )}
        </For>
      </select>
      <label for={`${prefix()}-kind`}>{copy.formula}</label>
      <select id={`${prefix()}-kind`} name="kind">
        <For each={Object.values(CostLineKind)}>
          {(kind) => (
            <option selected={props.line?.kind === kind} value={kind}>
              {costKindLabel(kind)}
            </option>
          )}
        </For>
      </select>
      <label for={`${prefix()}-parameter`}>
        {copy.amount} / {copy.rate}
      </label>
      <input
        defaultValue={props.line == null ? "" : parameterText(props.line)}
        id={`${prefix()}-parameter`}
        inputmode="decimal"
        name="parameter"
        type="text"
      />
      <label for={`${prefix()}-timing`}>{copy.timing}</label>
      <select id={`${prefix()}-timing`} name="timing">
        <For each={Object.values(CostTiming)}>
          {(timing) => (
            <option selected={props.line?.timing === timing} value={timing}>
              {timingLabel(timing)}
            </option>
          )}
        </For>
      </select>
      <EvidenceFields
        evidenceClass={props.line?.evidence.evidenceClass ?? EvidenceClass.HYPOTHESIS}
        prefix={prefix()}
        source={props.line?.evidence.source ?? ""}
      />
      <label class="check">
        <input
          defaultChecked={props.line?.isItemized === true}
          name="itemized"
          type="checkbox"
          value="yes"
        />
        {copy.partOfAggregate}
      </label>
      <ProblemList problems={action.problems()} />
      <button class="button" disabled={action.isSaving()} type="submit">
        {copy.save}
      </button>
    </form>
  );
}

function clearTypedFields(form: HTMLFormElement): void {
  for (const field of form.querySelectorAll("input")) {
    if (field.type === "checkbox") {
      field.checked = false;
      continue;
    }
    field.value = "";
  }
}

function costLineFrom(form: FormData): CostLineRequest {
  const kind = enumValue(Object.values(CostLineKind), formText(form, "kind")) ?? CostLineKind.FIXED;
  const parameter = isRateKind(kind)
    ? optionalBasisPoints(form, "parameter")
    : optionalCents(form, "parameter");
  return {
    amountInCents: isRateKind(kind) ? null : parameter,
    evidence: {
      evidenceClass:
        enumValue(Object.values(EvidenceClass), formText(form, "evidence")) ??
        EvidenceClass.HYPOTHESIS,
      source: formText(form, "source"),
    },
    group: enumValue(Object.values(CostGroup), formText(form, "group")) ?? CostGroup.ACQUISITION,
    isItemized: formText(form, "itemized") === "yes",
    kind,
    label: formText(form, "label"),
    rateInBasisPoints: isRateKind(kind) ? parameter : null,
    timing:
      enumValue(Object.values(CostTiming), formText(form, "timing")) ?? CostTiming.BEFORE_SALE,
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
