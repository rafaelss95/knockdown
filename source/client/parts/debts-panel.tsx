import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { DebtRequest, LotPageView } from '#source/contract/api.ts';
import type { StoredDebt } from '#source/contract/shared.ts';
import type { LikelihoodEntry } from '#source/domain/debt.ts';
import type { SaleType } from '#source/domain/diligence.ts';
import { recordDebt, removeDebt } from '#source/client/api/lots.ts';
import {
  copy,
  debtKindLabel,
  debtLikelihoodLabel,
  debtPayerLabel,
  debtPeriodLabel,
  debtStatusLabel,
  likelihoodReasonText,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formatCalendarDate, formatMoney, parseWholeNumber } from '#source/client/format.ts';
import {
  centsOrZero,
  clearTypedFields,
  FormError,
  formText,
  optionalCents,
  submittedForm,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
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
} from '#source/domain/debt.ts';

const periodOrder = [
  DebtPeriod.BEFORE_ACQUISITION,
  DebtPeriod.ACQUISITION_YEAR,
  DebtPeriod.AFTER_ACQUISITION,
  DebtPeriod.WITHOUT_YEAR,
] as const;

export function DebtsPanel(props: DebtsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordDebt(props.view.opportunity.id, debtFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="debts-title" className="panel">
      <h2 id="debts-title">{copy.debtList}</h2>
      <p className="muted">{copy.propertyTaxSteps}</p>
      <DebtsSummary
        onRemove={async (debtId) =>
          action.run(async () => removeDebt(props.view.opportunity.id, debtId))
        }
        view={props.view}
      />
      <details>
        <summary>{copy.addDebt}</summary>
        <form className="form form-inline" onSubmit={submit}>
          <label htmlFor="debt-kind">{copy.debtKind}</label>
          <select defaultValue={DebtKind.MUNICIPAL_PROPERTY_TAX} id="debt-kind" name="kind">
            {Object.values(DebtKind).map((kind) => (
              <option key={kind} value={kind}>
                {debtKindLabel(kind)}
              </option>
            ))}
          </select>
          <label htmlFor="debt-year">{copy.debtYear}</label>
          <input id="debt-year" inputMode="numeric" name="year" type="text" />
          <label htmlFor="debt-description">{copy.description}</label>
          <input id="debt-description" name="description" type="text" />
          <label htmlFor="debt-principal">{copy.principal}</label>
          <input id="debt-principal" inputMode="decimal" name="principal" required type="text" />
          <label htmlFor="debt-fine">{copy.fine}</label>
          <input id="debt-fine" inputMode="decimal" name="fine" type="text" />
          <label htmlFor="debt-interest">{copy.interest}</label>
          <input id="debt-interest" inputMode="decimal" name="interest" type="text" />
          <label htmlFor="debt-reference-date">{copy.referenceDate}</label>
          <input id="debt-reference-date" name="referenceDate" required type="date" />
          <label htmlFor="debt-status">{copy.debtStatus}</label>
          <select defaultValue={DebtStatus.OPEN} id="debt-status" name="status">
            {Object.values(DebtStatus).map((status) => (
              <option key={status} value={status}>
                {debtStatusLabel(status)}
              </option>
            ))}
          </select>
          <label htmlFor="debt-payer">{copy.debtPayer}</label>
          <select id="debt-payer" name="payer">
            {Object.values(DebtPayer).map((payer) => (
              <option key={payer} value={payer}>
                {debtPayerLabel(payer)}
              </option>
            ))}
          </select>
          <label htmlFor="debt-source">{copy.source}</label>
          <input id="debt-source" name="source" required type="text" />
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.recordDebt}
          </button>
        </form>
      </details>
    </section>
  );
}

export function DebtsSummary(props: DebtsSummaryProps): ReactNode {
  return props.view.analysis.debts.length > 0 ? (
    <>
      {debtGroups(props.view.analysis.debts, props.view.acquisitionYear).map((group) => (
        <Fragment key={contentKey(group)}>
          {group.period ? <h3>{debtPeriodLabel(group.period)}</h3> : null}
          <ul className="stack">
            {group.debts.map((entry) => (
              <DebtItem
                key={contentKey(entry)}
                entry={entry}
                onRemove={props.onRemove}
                saleType={props.view.opportunity.lot.saleType}
              />
            ))}
          </ul>
        </Fragment>
      ))}
      <p>
        {copy.buyerDebts}: {formatMoney(props.view.analysis.debtLine?.amountInCents ?? 0)}
      </p>
    </>
  ) : (
    <p className="muted">{copy.emptyDebts}</p>
  );
}

function DebtItem(props: DebtItemProps): ReactNode {
  const { onRemove } = props;
  const likelihood = (): LikelihoodEntry => debtLikelihood(props.entry.debt, props.saleType);
  return (
    <li>
      <p>
        <strong>
          {debtKindLabel(props.entry.debt.kind)}{' '}
          {props.entry.debt.year == null ? '' : String(props.entry.debt.year)}
        </strong>{' '}
        {props.entry.debt.description}{' '}
        <span className="number">{formatMoney(debtTotalInCents(props.entry.debt))}</span>
      </p>
      <p className="muted">
        {copy.principal} {formatMoney(props.entry.debt.principalInCents)} · {copy.fine}{' '}
        {formatMoney(props.entry.debt.fineInCents)} · {copy.interest}{' '}
        {formatMoney(props.entry.debt.interestInCents)} · {debtStatusLabel(props.entry.debt.status)}{' '}
        · {copy.debtPayer}: {debtPayerLabel(props.entry.debt.payer)} · {copy.referenceDate}{' '}
        {formatCalendarDate(props.entry.debt.referenceDate)} · {copy.source}:{' '}
        {props.entry.debt.source}
      </p>
      <p className="debt-likelihood" data-tone={likelihoodTone(likelihood().likelihood)}>
        {copy.debtLikelihood}: <strong>{debtLikelihoodLabel(likelihood().likelihood)}</strong>,{' '}
        {likelihoodReasonText(likelihood().reason)}.
      </p>
      {onRemove ? (
        <button
          className="button button-quiet"
          onClick={() => onRemove(props.entry.id)}
          type="button"
        >
          {copy.remove}
        </button>
      ) : null}
    </li>
  );
}

function likelihoodTone(likelihood: DebtLikelihood): string {
  switch (likelihood) {
    case DebtLikelihood.HIGH: {
      return 'loss';
    }
    case DebtLikelihood.LOW: {
      return 'quiet';
    }
    case DebtLikelihood.MEDIUM: {
      return 'warning';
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
  const kind = enumValue(Object.values(DebtKind), formText(form, 'kind'));
  const status = enumValue(Object.values(DebtStatus), formText(form, 'status'));
  const payer = enumValue(Object.values(DebtPayer), formText(form, 'payer'));
  if (kind == null || status == null || payer == null) {
    throw new FormError(['debt']);
  }
  const principalInCents = optionalCents(form, 'principal');
  const fineInCents = centsOrZero(form, 'fine');
  const interestInCents = centsOrZero(form, 'interest');
  if (principalInCents == null || fineInCents == null || interestInCents == null) {
    throw new FormError([DebtProblem.AMOUNTS]);
  }
  const yearText = formText(form, 'year');
  const year = yearText.length === 0 ? null : parseWholeNumber(yearText);
  if (yearText.length > 0 && year == null) {
    throw new FormError([DebtProblem.YEAR]);
  }
  return {
    description: formText(form, 'description'),
    fineInCents,
    interestInCents,
    kind,
    payer,
    principalInCents,
    referenceDate: formText(form, 'referenceDate'),
    source: formText(form, 'source'),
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
