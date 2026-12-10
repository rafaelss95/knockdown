import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { DebtRequest, LotPageView } from "#source/contract/api.ts";
import type { StoredDebt } from "#source/contract/shared.ts";
import type { LikelihoodEntry } from "#source/domain/debt.ts";
import type { SaleType } from "#source/domain/diligence.ts";
import { recordDebt, removeDebt } from "#source/client/api/lots.ts";
import {
  copy,
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtStatusLabel,
  likelihoodReasonText,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { formatCalendarDate, formatMoney, parseWholeNumber } from "#source/client/format.ts";
import {
  centsOrZero,
  clearTypedFields,
  FormError,
  formText,
  optionalCents,
  submittedForm,
} from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import {
  DebtKind,
  DebtLikelihood,
  debtLikelihood,
  DebtPayer,
  DebtPeriod,
  debtPeriod,
  DebtProblem,
  DebtStatus,
  debtTotalInCents,
} from "#source/domain/debt.ts";

const periodOrder = [
  DebtPeriod.BEFORE_ACQUISITION,
  DebtPeriod.ACQUISITION_YEAR,
  DebtPeriod.AFTER_ACQUISITION,
  DebtPeriod.WITHOUT_YEAR,
] as const;

export function DebtsPanel(props: DebtsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordDebt(props.view.opportunity.id, debtFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="debts-title" class="panel">
      <h2 id="debts-title">{copy.debtList}</h2>
      <p class="muted">{copy.propertyTaxSteps}</p>
      <DebtsSummary
        onRemove={async (debtId) =>
          action.run(async () => removeDebt(props.view.opportunity.id, debtId))
        }
        view={props.view}
      />
      <details>
        <summary>{copy.addDebt}</summary>
        <form class="form form-inline" onSubmit={submit}>
          <label for="debt-kind">{copy.debtKind}</label>
          <select id="debt-kind" name="kind">
            <For each={Object.values(DebtKind)}>
              {(kind) => (
                <option selected={kind === DebtKind.MUNICIPAL_PROPERTY_TAX} value={kind}>
                  {debtKindLabel(kind)}
                </option>
              )}
            </For>
          </select>
          <label for="debt-year">{copy.debtYear}</label>
          <input id="debt-year" inputmode="numeric" name="year" type="text" />
          <label for="debt-description">{copy.description}</label>
          <input id="debt-description" name="description" type="text" />
          <label for="debt-principal">{copy.principal}</label>
          <input id="debt-principal" inputmode="decimal" name="principal" required type="text" />
          <label for="debt-fine">{copy.fine}</label>
          <input id="debt-fine" inputmode="decimal" name="fine" type="text" />
          <label for="debt-interest">{copy.interest}</label>
          <input id="debt-interest" inputmode="decimal" name="interest" type="text" />
          <label for="debt-reference-date">{copy.referenceDate}</label>
          <input id="debt-reference-date" name="referenceDate" required type="date" />
          <label for="debt-status">{copy.debtStatus}</label>
          <select id="debt-status" name="status">
            <For each={Object.values(DebtStatus)}>
              {(status) => (
                <option selected={status === DebtStatus.OPEN} value={status}>
                  {debtStatusLabel(status)}
                </option>
              )}
            </For>
          </select>
          <label for="debt-payer">{copy.debtPayer}</label>
          <select id="debt-payer" name="payer">
            <For each={Object.values(DebtPayer)}>
              {(payer) => <option value={payer}>{debtPayerLabel(payer)}</option>}
            </For>
          </select>
          <label for="debt-source">{copy.source}</label>
          <input id="debt-source" name="source" required type="text" />
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
            {copy.recordDebt}
          </button>
        </form>
      </details>
    </section>
  );
}

function DebtsSummary(props: DebtsSummaryProps): JSX.Element {
  return (
    <Show
      fallback={<p class="muted">{copy.emptyDebts}</p>}
      when={(props.view.analysis.debts ?? []).length > 0}
    >
      <For each={debtGroups(props.view.analysis.debts ?? [], props.view.acquisitionYear)}>
        {(group) => (
          <>
            <Show when={group.period}>{(period) => <h3>{debtPeriodLabel(period())}</h3>}</Show>
            <ul class="stack">
              <For each={group.debts}>
                {(entry) => (
                  <DebtItem
                    entry={entry}
                    onRemove={props.onRemove}
                    saleType={props.view.opportunity.lot.saleType}
                  />
                )}
              </For>
            </ul>
          </>
        )}
      </For>
      <p>
        {copy.buyerDebts}: {formatMoney(props.view.analysis.debtLine?.amountInCents ?? 0)}
      </p>
    </Show>
  );
}

function DebtItem(props: DebtItemProps): JSX.Element {
  const likelihood = (): LikelihoodEntry => debtLikelihood(props.entry.debt, props.saleType);
  return (
    <li>
      <p>
        <strong>
          {debtKindLabel(props.entry.debt.kind)}{" "}
          {props.entry.debt.year == null ? "" : String(props.entry.debt.year)}
        </strong>{" "}
        {props.entry.debt.description}{" "}
        <span class="number">{formatMoney(debtTotalInCents(props.entry.debt))}</span>
      </p>
      <p class="muted">
        {copy.principal} {formatMoney(props.entry.debt.principalInCents)} · {copy.fine}{" "}
        {formatMoney(props.entry.debt.fineInCents)} · {copy.interest}{" "}
        {formatMoney(props.entry.debt.interestInCents)} · {debtStatusLabel(props.entry.debt.status)}{" "}
        · {copy.debtPayer}: {debtPayerLabel(props.entry.debt.payer)} · {copy.referenceDate}{" "}
        {formatCalendarDate(props.entry.debt.referenceDate)} · {copy.source}:{" "}
        {props.entry.debt.source}
      </p>
      <p class="debt-likelihood" data-tone={likelihoodTone(likelihood().likelihood)}>
        {copy.debtLikelihood}: <strong>{debtLikelihoodLabel(likelihood().likelihood)}</strong>,{" "}
        {likelihoodReasonText(likelihood().reason)}.
      </p>
      <Show when={props.onRemove}>
        {(remove) => (
          <button
            class="button"
            data-tone="secondary"
            onClick={() => remove()(props.entry.id)}
            type="button"
          >
            {copy.remove}
          </button>
        )}
      </Show>
    </li>
  );
}

function likelihoodTone(likelihood: DebtLikelihood): string {
  switch (likelihood) {
    case DebtLikelihood.HIGH: {
      return "loss";
    }
    case DebtLikelihood.LOW: {
      return "quiet";
    }
    case DebtLikelihood.MEDIUM: {
      return "warning";
    }
  }
}

function debtGroups(debts: readonly StoredDebt[], acquisitionYear: number | null): DebtGroup[] {
  if (acquisitionYear == null) {
    return [{ debts, period: null }];
  }
  const groups: DebtGroup[] = [];
  for (const period of periodOrder) {
    const members = debts.filter((entry) => debtPeriod(entry.debt, acquisitionYear) === period);
    if (members.length === 0) {
      continue;
    }
    groups.push({ debts: members, period });
  }
  return groups;
}

function debtFrom(form: FormData): DebtRequest {
  const kind = enumValue(Object.values(DebtKind), formText(form, "kind"));
  const status = enumValue(Object.values(DebtStatus), formText(form, "status"));
  const payer = enumValue(Object.values(DebtPayer), formText(form, "payer"));
  if (kind == null || status == null || payer == null) {
    throw new FormError(["debt"]);
  }
  const principalInCents = optionalCents(form, "principal");
  const fineInCents = centsOrZero(form, "fine");
  const interestInCents = centsOrZero(form, "interest");
  if (principalInCents == null || fineInCents == null || interestInCents == null) {
    throw new FormError([DebtProblem.AMOUNTS]);
  }
  const yearText = formText(form, "year");
  const year = yearText.length === 0 ? null : parseWholeNumber(yearText);
  if (yearText.length > 0 && year == null) {
    throw new FormError([DebtProblem.YEAR]);
  }
  return {
    description: formText(form, "description"),
    fineInCents,
    interestInCents,
    kind,
    payer,
    principalInCents,
    referenceDate: formText(form, "referenceDate"),
    source: formText(form, "source"),
    status,
    year,
  };
}

type DebtGroup = {
  debts: readonly StoredDebt[];
  period: DebtPeriod | null;
};

type DebtItemProps = {
  entry: StoredDebt;
  onRemove: ((debtId: string) => Promise<boolean>) | null;
  saleType: SaleType | null;
};

type DebtsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type DebtsSummaryProps = {
  onRemove: ((debtId: string) => Promise<boolean>) | null;
  view: LotPageView;
};
